-- Tablas del ARM. Todo dato lleva negocio_id y se protege con RLS. Dinero en céntimos.
-- Se ejecuta una sola vez en un proyecto vacío (Supabase > SQL Editor).

create table negocios (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  ajustes jsonb not null default '{}', -- mensajes, datos de pago, palabras clave, productos y disponibilidad
  creado timestamptz not null default now()
);

create table miembros (
  usuario_id uuid not null references auth.users on delete cascade,
  negocio_id uuid not null references negocios on delete cascade,
  rol text not null check (rol in ('dueno','asesor')),
  primary key (usuario_id, negocio_id)
);

create table clientes (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios on delete cascade,
  nombre text not null,
  canal text not null default 'telegram',
  canal_id text not null, -- id de Telegram o número de WhatsApp
  ubicacion text,
  creado timestamptz not null default now(),
  unique (negocio_id, canal, canal_id),
  unique (id, negocio_id)
);

-- Borrar un chat no borra al cliente.
create table chats (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios on delete cascade,
  cliente_id uuid not null,
  modo text not null default 'bot' check (modo in ('bot','espera','manual')),
  pedido jsonb,
  fallos int not null default 0,
  actualizado timestamptz not null default now(),
  foreign key (cliente_id, negocio_id) references clientes (id, negocio_id),
  unique (negocio_id, cliente_id),
  unique (id, negocio_id)
);

create table mensajes (
  id bigint generated always as identity primary key,
  negocio_id uuid not null references negocios on delete cascade,
  chat_id uuid not null,
  de text not null check (de in ('cliente','bot','asesor')),
  texto text not null default '',
  imagen text,
  creado timestamptz not null default now(),
  foreign key (chat_id, negocio_id) references chats (id, negocio_id) on delete cascade
);
create index on mensajes (chat_id, id);

create table ventas (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios on delete cascade,
  cliente_id uuid,
  numero int not null,
  producto text not null,
  valor bigint not null check (valor > 0),
  ciudad text not null,
  medio text not null,
  estado text not null default 'por_validar' check (estado in ('por_validar','validada','rechazada')),
  captura text,
  ubicacion text,
  creada timestamptz not null default now(),
  foreign key (cliente_id, negocio_id) references clientes (id, negocio_id),
  unique (negocio_id, numero)
);

create table gastos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios on delete cascade,
  categoria text not null,
  valor bigint not null check (valor > 0),
  fecha timestamptz not null default now()
);

create function es_miembro(n uuid) returns boolean
  language sql stable security definer set search_path = public
  as $$ select exists (select 1 from miembros where negocio_id = n and usuario_id = auth.uid()) $$;

-- Un usuario nuevo crea su negocio y queda como dueño.
create function crear_negocio(p_nombre text) returns uuid
  language plpgsql security definer set search_path = public as $$
declare n uuid;
begin
  insert into negocios (nombre) values (p_nombre) returning id into n;
  insert into miembros values (auth.uid(), n, 'dueno');
  return n;
end $$;
revoke execute on function crear_negocio(text) from public, anon;
grant execute on function crear_negocio(text) to authenticated;

alter table negocios enable row level security;
alter table miembros enable row level security;
alter table clientes enable row level security;
alter table chats enable row level security;
alter table mensajes enable row level security;
alter table ventas enable row level security;
alter table gastos enable row level security;

create policy ver_negocio on negocios for select using (es_miembro(id));
create policy editar_negocio on negocios for update using (es_miembro(id));
create policy ver_miembros on miembros for select using (usuario_id = auth.uid());
create policy clientes_propios on clientes for all using (es_miembro(negocio_id)) with check (es_miembro(negocio_id));
create policy chats_propios on chats for all using (es_miembro(negocio_id)) with check (es_miembro(negocio_id));
create policy mensajes_propios on mensajes for all using (es_miembro(negocio_id)) with check (es_miembro(negocio_id));
create policy ventas_propias on ventas for all using (es_miembro(negocio_id)) with check (es_miembro(negocio_id));
create policy gastos_propios on gastos for all using (es_miembro(negocio_id)) with check (es_miembro(negocio_id));

grant select, update on negocios to authenticated;
grant select on miembros to authenticated;
grant select, insert, update, delete on clientes, chats, mensajes, ventas, gastos to authenticated;
