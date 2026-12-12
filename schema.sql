begin;
create table problems(id integer primary key, spec jsonb not null);
create table solutions(problem integer references problems, ordinal integer, source jsonb, primary key(problem,ordinal));
create table runs(id bigint generated always as identity primary key, problem integer references problems, created_at timestamptz default now(), snapshot jsonb);
create table test_cases(run bigint references runs, ordinal integer, spec jsonb, primary key(run,ordinal));
create table results(run bigint, test integer, candidate integer, verdict jsonb, primary key(run,test,candidate), foreign key(run,test) references test_cases);
alter table problems enable row level security;
alter table solutions enable row level security;
alter table runs enable row level security;
alter table test_cases enable row level security;
alter table results enable row level security;
create function save_audit(payload jsonb) returns void language plpgsql as $$
declare pid integer := (payload->>'idx')::integer; rid bigint;
begin
 insert into problems values(pid,payload->'p') on conflict(id) do update set spec=excluded.spec;
 delete from solutions where problem=pid;
 insert into solutions values(pid,0,payload->'p'->'code');
 insert into solutions select pid,n,v from jsonb_array_elements(payload->'p'->'mutants') with ordinality as m(v,n);
 insert into runs(problem,snapshot) values(pid,payload->'p') returning id into rid;
 insert into test_cases select rid,n,v-'cells' from jsonb_array_elements(payload->'rows') with ordinality as t(v,n);
 insert into results select rid,n,k,c from jsonb_array_elements(payload->'rows') with ordinality as t(v,n), lateral jsonb_array_elements(v->'cells') with ordinality as a(c,k);
end $$;
revoke execute on function save_audit(jsonb) from public;
grant execute on function save_audit(jsonb) to service_role;
commit;
