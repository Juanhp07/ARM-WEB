-- Tablas base del ARM. Todo dato lleva negocio_id y se protege con RLS.
create table negocios (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  comision_pct numeric not null default 10 check (comision_pct between 0 and 100),
  zona_horaria text not null default 'America/Bogota'
);
create table miembros (
  usuario_id uuid not null references auth.users on delete cascade,
  negocio_id uuid not null references negocios on delete cascade,
  rol text not null check (rol in ('dueno','lider')),
  primary key (usuario_id, negocio_id)
);
create table chats (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios on delete cascade,
  canal text not null default 'telegram',
  chat_externo text not null,
  unique (canal, chat_externo)
);
create table vendedores (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios on delete cascade,
  nombre text not null,
  telegram_id text
);
create table ventas (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios on delete cascade,
  numero int not null,
  vendedor_id uuid references vendedores,
  ciudad text, referencia text,
  valor bigint not null check (valor > 0),
  medio_pago text,
  estado text not null default 'por_validar' check (estado in ('por_validar','validada','rechazada','anulada')),
  comision bigint,
  mensaje_original text,
  mensaje_id text,
  creada timestamptz not null default now(),
  unique (negocio_id, numero),
  unique (negocio_id, mensaje_id)
);
create table gastos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios on delete cascade,
  categoria text not null,
  valor bigint not null check (valor > 0),
  fecha date not null default current_date
);

create function es_miembro(n uuid) returns boolean
  language sql stable security definer set search_path = public
  as $$ select exists (select 1 from miembros where negocio_id = n and usuario_id = auth.uid()) $$;

-- Un usuario nuevo crea su negocio y queda como dueño.
create function crear_negocio(nombre text) returns uuid
  language plpgsql security definer set search_path = public as $$
declare n uuid;
begin
  insert into negocios (nombre) values (nombre) returning id into n;
  insert into miembros values (auth.uid(), n, 'dueno');
  return n;
end $$;

alter table negocios enable row level security;
alter table miembros enable row level security;
alter table chats enable row level security;
alter table vendedores enable row level security;
alter table ventas enable row level security;
alter table gastos enable row level security;

create policy ver_negocio on negocios for select using (es_miembro(id));
create policy editar_negocio on negocios for update using (es_miembro(id));
create policy ver_miembros on miembros for select using (usuario_id = auth.uid());
create policy chats_propios on chats for all using (es_miembro(negocio_id)) with check (es_miembro(negocio_id));
create policy vendedores_propios on vendedores for all using (es_miembro(negocio_id)) with check (es_miembro(negocio_id));
create policy ventas_propias on ventas for all using (es_miembro(negocio_id)) with check (es_miembro(negocio_id));
create policy gastos_propios on gastos for all using (es_miembro(negocio_id)) with check (es_miembro(negocio_id));
