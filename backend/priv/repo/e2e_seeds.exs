alias App.{Repo, Cie10Code, Cie10Substance}

flags = %{
  "perinatal" => false,
  "pediatric" => false,
  "maternity" => false,
  "adult" => false,
  "exclusive_gender" => "",
  "no_principal" => false,
  "poa_exempt" => false
}

for {code, description} <- [
      {"J", "Enfermedades del aparato respiratorio"},
      {"J45", "Asma"},
      {"J45.2", "Asma leve intermitente"},
      {"J45.3", "Asma leve persistente"},
      {"J45.30", "Asma leve persistente, sin complicación"},
      {"J45.31", "Asma leve persistente con exacerbación (aguda)"},
      {"J45.9", "Otras formas y asma no especificada"},
      {"T40.2X1", "Envenenamiento por otros opiáceos, accidental (no intencionado)"}
    ] do
  Repo.insert!(
    %Cie10Code{code: code, description: description, type: "diagnosis", metadata: flags},
    on_conflict: :nothing,
    conflict_target: :code
  )
end

Repo.insert!(
  %Cie10Substance{name: "hidromorfona", codes: ["T40.2X1", "T40.2X2", "T40.2X3"]},
  on_conflict: :nothing,
  conflict_target: :name
)
