
"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";

export default function Home() {
  const [imagenes, setImagenes] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [url, setUrl] = useState("");
  const [archivo, setArchivo] = useState(null);
  const [editando, setEditando] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    cargarImagenes();
  }, []);

  // Cargar imágenes
  async function cargarImagenes() {
    setCargando(true);

    const { data, error } = await supabase
      .from("imagenes")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      alert("Error al cargar imágenes: " + error.message);
    } else {
      setImagenes(data || []);
    }

    setCargando(false);
  }

  // Agregar o actualizar imagen
  async function guardarImagen(e) {
    e.preventDefault();

    if (!titulo.trim()) {
      alert("Escribe un título");
      return;
    }

    if (!archivo && !url.trim() && editando === null) {
      alert("Selecciona una imagen o escribe una URL");
      return;
    }

    setGuardando(true);

    try {
      let urlImagen = url.trim();

      // Subir archivo a Supabase Storage
      if (archivo) {
        const nombreArchivo =
          `${Date.now()}-${archivo.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;

        const { error: errorSubida } = await supabase.storage
          .from("imagenes")
          .upload(nombreArchivo, archivo, {
            contentType: archivo.type,
            upsert: false,
          });

        if (errorSubida) {
          throw errorSubida;
        }

        const { data: publicData } = supabase.storage
          .from("imagenes")
          .getPublicUrl(nombreArchivo);

        urlImagen = publicData.publicUrl;
      }

      const datos = {
        titulo: titulo.trim(),
        descripcion: descripcion.trim(),
        url: urlImagen,
      };

      // Editar imagen
      if (editando !== null) {
        const { data, error } = await supabase
          .from("imagenes")
          .update(datos)
          .eq("id", editando)
          .select()
          .single();

        if (error) {
          throw error;
        }

        setImagenes((actuales) =>
          actuales.map((img) =>
            img.id === editando ? data : img
          )
        );

        alert("Imagen actualizada correctamente");
      } else {
        // Agregar imagen
        const { data, error } = await supabase
          .from("imagenes")
          .insert([datos])
          .select()
          .single();

        if (error) {
          throw error;
        }

        setImagenes((actuales) => [data, ...actuales]);

        alert("Imagen agregada correctamente");
      }

      limpiarFormulario();

    } catch (error) {
      alert("Error: " + error.message);
    } finally {
      setGuardando(false);
    }
  }

  // Preparar edición
  function editarImagen(img) {
    setEditando(img.id);
    setTitulo(img.titulo);
    setDescripcion(img.descripcion || "");
    setUrl(img.url);
    setArchivo(null);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  // Eliminar imagen
  async function eliminarImagen(id) {
    if (!confirm("¿Seguro que deseas eliminar esta imagen?")) {
      return;
    }

    const { error } = await supabase
      .from("imagenes")
      .delete()
      .eq("id", id);

    if (error) {
      alert("Error al eliminar: " + error.message);
    } else {
      setImagenes((actuales) =>
        actuales.filter((img) => img.id !== id)
      );

      alert("Imagen eliminada correctamente");
    }
  }

  // Limpiar formulario
  function limpiarFormulario() {
    setEditando(null);
    setTitulo("");
    setDescripcion("");
    setUrl("");
    setArchivo(null);

    const inputArchivo = document.getElementById("archivoImagen");

    if (inputArchivo) {
      inputArchivo.value = "";
    }
  }

  // Buscar imágenes
  const filtradas = imagenes.filter((img) =>
    img.titulo.toLowerCase().includes(busqueda.toLowerCase())
  );

  return (
    <main className="min-h-screen bg-gray-100 p-6 md:p-10 text-gray-800">
      <div className="max-w-6xl mx-auto">

        <h1 className="text-4xl font-bold text-center mb-3">
          Galería de Imágenes
        </h1>

        <p className="text-center text-gray-500 mb-8">
          Administra tus imágenes fácilmente
        </p>

        <section className="bg-white rounded-xl shadow p-6 mb-8">
          <h2 className="text-xl font-bold mb-4">
            {editando !== null
              ? "Editar imagen"
              : "Agregar nueva imagen"}
          </h2>

          <form onSubmit={guardarImagen} className="grid gap-4">
            <input
              className="border rounded-lg p-3"
              placeholder="Título de la imagen"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
            />

            <div>
              <label className="block mb-2 font-medium">
                Seleccionar imagen desde mi computadora
              </label>

              <input
                id="archivoImagen"
                type="file"
                className="w-full border rounded-lg p-3"
                accept="image/*"
                onChange={(e) =>
                  setArchivo(e.target.files?.[0] || null)
                }
              />
            </div>

            <textarea
              className="border rounded-lg p-3"
              placeholder="Descripción"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
            />

            <input
              className="border rounded-lg p-3"
              placeholder="URL de la imagen (opcional si seleccionas un archivo)"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={guardando}
                className="bg-blue-600 text-white px-5 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {guardando
                  ? "Subiendo y guardando..."
                  : editando !== null
                  ? "Guardar cambios"
                  : "Agregar imagen"}
              </button>

              {editando !== null && (
                <button
                  type="button"
                  onClick={limpiarFormulario}
                  className="bg-gray-500 text-white px-5 py-3 rounded-lg"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </section>

        <div className="mb-6">
          <input
            className="w-full border rounded-lg p-3 bg-white"
            placeholder="Buscar imagen por título..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>

        <h2 className="text-2xl font-bold mb-5">
          Mis imágenes ({filtradas.length})
        </h2>

        {cargando ? (
          <p className="text-center text-gray-500">
            Cargando imágenes...
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtradas.map((img) => (
              <article
                key={img.id}
                className="bg-white rounded-xl shadow overflow-hidden"
              >
                <img
                  src={img.url}
                  alt={img.titulo}
                  className="w-full h-52 object-cover"
                />

                <div className="p-5">
                  <h3 className="font-bold text-xl mb-2">
                    {img.titulo}
                  </h3>

                  <p className="text-gray-500 mb-4">
                    {img.descripcion}
                  </p>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => editarImagen(img)}
                      className="flex-1 bg-yellow-500 text-white rounded-lg py-2 hover:bg-yellow-600"
                    >
                      Editar
                    </button>

                    <button
                      type="button"
                      onClick={() => eliminarImagen(img.id)}
                      className="flex-1 bg-red-600 text-white rounded-lg py-2 hover:bg-red-700"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {!cargando && filtradas.length === 0 && (
          <p className="text-center text-gray-500 mt-8">
            No se encontraron imágenes.
          </p>
        )}

      </div>
    </main>
  );
}
