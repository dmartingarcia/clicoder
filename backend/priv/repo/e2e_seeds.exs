# Códigos mínimos para los e2e de SEO y árbol (solo CI). No forma parte de los seeds reales:
# la carga completa de la CIE-10 es `mix cie10.import`.
alias App.{Repo, Cie10Code}

for {code, description} <- [
      {"J", "Enfermedades del aparato respiratorio"},
      {"J45", "Asma"},
      {"J45.2", "Asma leve intermitente"},
      {"J45.3", "Asma leve persistente"},
      {"J45.30", "Asma leve persistente, sin complicación"},
      {"J45.31", "Asma leve persistente con exacerbación (aguda)"},
      {"J45.9", "Otras formas y asma no especificada"}
    ] do
  Repo.insert!(
    %Cie10Code{code: code, description: description, type: "diagnosis", metadata: %{}},
    on_conflict: :nothing,
    conflict_target: :code
  )
end
