begin;
create table public.shipments (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 farmer text not null check(length(trim(farmer)) between 1 and 80),
 product text not null check(length(trim(product)) between 1 and 80),
 location text not null check(length(trim(location)) between 1 and 80),
 quantity integer not null check(quantity between 1 and 10000000),
 stage text not null check(stage in ('Harvested','Packed','In transit','Delivered')),
 created_at timestamptz not null default now(),
 history jsonb not null default '[]'
);
create index shipments_by_user on public.shipments(owner_id,created_at desc);
alter table public.shipments enable row level security;
revoke all on public.shipments from public, anon, authenticated;
grant select, delete, insert(farmer,product,location,quantity,stage), update(farmer,product,location,quantity,stage) on public.shipments to authenticated;
create policy private_shipments on public.shipments for all to authenticated
using ((select auth.uid())=owner_id) with check ((select auth.uid())=owner_id);
create function public.record_stage() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='INSERT' or new.stage is distinct from old.stage then
 new.history:=new.history||jsonb_build_array(jsonb_build_object('stage',new.stage,'at',now()));
 end if;
 return new;
end;
$$;
create trigger track_stage before insert or update on public.shipments for each row execute function public.record_stage();
commit;
