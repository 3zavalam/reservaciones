-- Función para crear una reservación de forma atómica.
-- Usa FOR UPDATE para bloquear la fila y evitar reservas dobles en concurrencia.
create or replace function create_reservation(
  p_table_id      uuid,
  p_customer_name text,
  p_customer_phone text,
  p_occupants     int,
  p_business_date date
)
returns reservations
language plpgsql
security definer
as $$
declare
  v_reservation reservations;
begin
  -- Intenta bloquear una reservación existente para esta mesa y fecha
  perform id
    from reservations
    where table_id = p_table_id
      and business_date = p_business_date
      and status != 'cancelled'
    for update;

  -- Si ya existe una, lanza error
  if found then
    raise exception 'MESA_NO_DISPONIBLE';
  end if;

  -- Si está libre, inserta
  insert into reservations (table_id, customer_name, customer_phone, occupants, business_date)
    values (p_table_id, p_customer_name, p_customer_phone, p_occupants, p_business_date)
    returning * into v_reservation;

  return v_reservation;
end;
$$;
