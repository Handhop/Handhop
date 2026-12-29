import type { Metadata } from "next";

import { AreaForm, CategoryForm } from "@/components/Forms";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Categories and areas | Handhop Admin" };

export default async function Categories() {
  const { supabase } = await requireAdmin();
  const [{ data: categories }, { data: areas }] = await Promise.all([
    supabase.from("categories").select("id, name, pricing_style, is_active").order("sort_order").order("name"),
    supabase.from("launch_areas").select("id, name, is_open").order("name"),
  ]);

  return (
    <>
      <h1>Categories and areas</h1>
      <section className="card">
        <h2 style={{ margin: 0, fontSize: "1.1rem" }}>Service categories</h2>
        {(categories ?? []).map((c) => (
          <CategoryForm key={c.id} id={c.id} name={c.name} style={c.pricing_style} active={c.is_active} />
        ))}
        <h3 style={{ margin: "0.5rem 0 0" }}>Add a category</h3>
        <CategoryForm />
      </section>
      <section className="card">
        <h2 style={{ margin: 0, fontSize: "1.1rem" }}>Launch areas</h2>
        <p className="muted">Closing an area stops new sign-ups and bookings there.</p>
        {(areas ?? []).map((a) => (
          <AreaForm key={a.id} id={a.id} name={a.name} open={a.is_open} />
        ))}
      </section>
    </>
  );
}
