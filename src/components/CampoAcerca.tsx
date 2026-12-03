"use client";

import { useState } from "react";

export const ACERCA_MAX = 600;

// "Acerca de mí": la carrera del barbero, sus especialidades y cursos.
export function CampoAcerca({ inicial, ajeno = false }: { inicial: string | null; ajeno?: boolean }) {
  const [texto, setTexto] = useState(inicial ?? "");
  return (
    <label className="campo">
      <span>Acerca de {ajeno ? "su trabajo" : "mí"}</span>
      <textarea
        name="acerca"
        rows={5}
        maxLength={ACERCA_MAX}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder={"Corto desde 2015. Me especializo en degradados y rizos.\nCursos: colorimetría (2022), barbería clásica (2019)."}
      />
      <small>
        {ajeno ? "Su carrera, en qué es bueno y los cursos que ha tomado." : "Tu carrera, en qué eres bueno y los cursos que has tomado."} Sale en {ajeno ? "su" : "tu"} perfil. {texto.length}/{ACERCA_MAX}
      </small>
    </label>
  );
}
