import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const SUPABASE_URL = "https://npgoykizyeyjwpbnoexa.supabase.co";
const SUPABASE_KEY = "sb_publishable_PZXpl29cuB8MS2OXMmseBw_cNn8rs8r";
const clienteSupabase = createClient(SUPABASE_URL, SUPABASE_KEY);
export const SupabaseDB = {
  async listar(tabla, columnas = "*") {
    const { data, error } = await clienteSupabase.from(tabla).select(columnas);
    if (error) { console.error("Error consultando " + tabla, error); throw error; }
    return data || [];
  },
  async obtenerTodos(tabla, columnas = "*") { return this.listar(tabla, columnas); },
  async obtenerPorId(tabla, id, campoId = "id") {
    const { data, error } = await clienteSupabase.from(tabla).select("*").eq(campoId, id).single();
    if (error) { console.error("Error buscando registro", error); throw error; }
    return data;
  },
  async buscar(tabla, campo, valor) {
    const { data, error } = await clienteSupabase.from(tabla).select("*").eq(campo, valor);
    if (error) { console.error("Error buscando en " + tabla, error); throw error; }
    return data || [];
  },
  async crear(tabla, registro) {
    const { data, error } = await clienteSupabase.from(tabla).insert(registro).select();
    if (error) { console.error("Error creando registro", error); throw error; }
    return data || [];
  },
  async actualizar(tabla, id, cambios, campoId = "id") {
    const { data, error } = await clienteSupabase.from(tabla).update(cambios).eq(campoId, id).select();
    if (error) { console.error("Error actualizando registro", error); throw error; }
    return data || [];
  },
  async eliminar(tabla, id, campoId = "id") {
    const { data, error } = await clienteSupabase.from(tabla).delete().eq(campoId, id).select();
    if (error) { console.error("Error eliminando registro", error); throw error; }
    return data || [];
  }
};
window.SupabaseDB = SupabaseDB;
