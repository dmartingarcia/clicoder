defmodule AppWeb.Cie10ControllerTest do
  use AppWeb.ConnCase, async: true

  alias App.Repo
  alias App.Cie10Code
  alias App.Cie10Substance

  setup do
    Repo.insert!(%Cie10Code{
      code: "A00",
      description: "Cólera",
      type: "diagnosis",
      metadata: %{perinatal: false, pediatric: false, maternity: false, adult: false}
    })

    Repo.insert!(%Cie10Code{
      code: "A00.0",
      description: "Cólera debido a Vibrio cholerae 01",
      type: "diagnosis",
      metadata: %{}
    })

    Repo.insert!(%Cie10Code{
      code: "0016070",
      description: "Derivación de ventrículo cerebral",
      type: "procedure",
      metadata: %{class_name: "Médico-Quirúrgica", approach: "Abierto"}
    })

    Repo.insert!(%Cie10Code{
      code: "T51.3X1",
      description: "1-Propanol",
      type: "chemical",
      metadata: %{all_codes: ["T51.3X1", "T51.3X2", "T51.3X3", "T51.3X4"]}
    })

    :ok
  end

  describe "index/2" do
    setup %{conn: conn} do
      previous = Application.get_env(:app, :sitemap_token)
      Application.put_env(:app, :sitemap_token, "tok-test")
      on_exit(fn -> Application.put_env(:app, :sitemap_token, previous) end)
      {:ok, conn: put_req_header(conn, "x-sitemap-token", "tok-test")}
    end

    test "rejects missing or wrong token", %{conn: conn} do
      bad = put_req_header(conn, "x-sitemap-token", "otro")
      assert get(bad, ~p"/api/cie10/codes") |> json_response(403)

      none = delete_req_header(conn, "x-sitemap-token")
      assert get(none, ~p"/api/cie10/codes") |> json_response(403)
    end

    test "denies everything when no token is configured", %{conn: conn} do
      Application.put_env(:app, :sitemap_token, "")
      assert get(conn, ~p"/api/cie10/codes") |> json_response(403)
    end

    test "lists codes paginated with totals", %{conn: conn} do
      conn = get(conn, ~p"/api/cie10/codes?per_page=2&page=1")
      body = json_response(conn, 200)

      assert length(body["codes"]) == 2
      assert body["total"] == 4
      assert body["total_pages"] == 2
      assert body["page"] == 1
      assert [%{"code" => _, "updated_at" => _} | _] = body["codes"]
    end

    test "second page returns the remaining codes", %{conn: conn} do
      conn = get(conn, ~p"/api/cie10/codes?per_page=3&page=2")
      assert length(json_response(conn, 200)["codes"]) == 1
    end

    test "invalid params fall back to defaults", %{conn: conn} do
      conn = get(conn, ~p"/api/cie10/codes?per_page=abc&page=-4")
      body = json_response(conn, 200)
      assert body["page"] == 1
      assert body["per_page"] == 5000
    end
  end

  describe "search/2 con varias palabras y tildes" do
    setup do
      for {code, desc} <- [
            {"I10", "Hipertensión esencial (primaria)"},
            {"J45.3", "Asma leve persistente"},
            {"J45.2", "Asma leve intermitente"}
          ] do
        Repo.insert!(%Cie10Code{code: code, description: desc, type: "diagnosis", metadata: %{}})
      end

      :ok
    end

    defp codes_for(conn, q) do
      conn
      |> get(~p"/api/cie10/search?#{[q: q]}")
      |> json_response(200)
      |> Map.fetch!("results")
      |> Enum.map(& &1["code"])
    end

    test "ignora tildes y mayúsculas", %{conn: conn} do
      assert "I10" in codes_for(conn, "hipertension")
      assert "I10" in codes_for(conn, "HIPERTENSIÓN")
    end

    test "exige todas las palabras, en cualquier orden", %{conn: conn} do
      resultado = codes_for(conn, "persistente asma")
      assert "J45.3" in resultado
      refute "J45.2" in resultado
    end

    test "una palabra que no está en la descripción no devuelve nada", %{conn: conn} do
      assert codes_for(conn, "asma zzzz") == []
    end
  end

  describe "show/2 con sustancias" do
    test "lista los nombres de las sustancias que apuntan al código", %{conn: conn} do
      Repo.insert!(%Cie10Substance{name: "morfina", codes: ["A00", "A00.1"]})
      Repo.insert!(%Cie10Substance{name: "Hidromorfona", codes: ["A00"]})
      Repo.insert!(%Cie10Substance{name: "otra", codes: ["Z99"]})

      result = json_response(get(conn, ~p"/api/cie10/codes/A00"), 200)["result"]

      assert result["substances"] == ["Hidromorfona", "morfina"]
    end

    test "sin sustancias devuelve una lista vacía", %{conn: conn} do
      result = json_response(get(conn, ~p"/api/cie10/codes/A00.0"), 200)["result"]
      assert result["substances"] == []
    end
  end

  describe "search/2 de sustancias" do
    setup do
      Repo.insert!(%Cie10Substance{
        name: "Hidromorfona",
        codes: ["T40.2X1", "T40.2X2", "T40.2X3"],
        notes: "opiáceo"
      })

      Repo.insert!(%Cie10Substance{name: "Etanol, alcohol de", codes: ["T51.0X1"]})

      Repo.insert!(%Cie10Code{
        code: "T51.0X1A",
        description: "Efecto tóxico de etanol, accidental",
        type: "diagnosis",
        metadata: %{}
      })

      :ok
    end

    test "encuentra la sustancia por su nombre con sus códigos", %{conn: conn} do
      [resultado] =
        json_response(get(conn, ~p"/api/cie10/search?q=hidromorfona"), 200)["results"]

      assert resultado["type"] == "chemical"
      assert resultado["description"] == "Hidromorfona"
      assert resultado["code"] == "T40.2X1"
      assert resultado["metadata"]["all_codes"] == ["T40.2X1", "T40.2X2", "T40.2X3"]
    end

    test "ignora tildes y mayúsculas en el nombre", %{conn: conn} do
      resultados = json_response(get(conn, ~p"/api/cie10/search?q=HIDROMORFONA"), 200)["results"]
      assert [%{"description" => "Hidromorfona"}] = resultados
    end

    test "la sustancia cuyo nombre empieza por lo escrito va antes que los diagnósticos", %{
      conn: conn
    } do
      [primero | _] = json_response(get(conn, ~p"/api/cie10/search?q=etanol"), 200)["results"]
      assert primero["type"] == "chemical"
    end

    test "sin filtro mezcla códigos y sustancias", %{conn: conn} do
      tipos =
        conn
        |> get(~p"/api/cie10/search?q=etanol")
        |> json_response(200)
        |> Map.fetch!("results")
        |> Enum.map(& &1["type"])
        |> Enum.sort()

      assert tipos == ["chemical", "diagnosis"]
    end

    test "con type=diagnosis no devuelve sustancias", %{conn: conn} do
      resultados =
        json_response(get(conn, ~p"/api/cie10/search?q=etanol&type=diagnosis"), 200)["results"]

      assert Enum.all?(resultados, &(&1["type"] == "diagnosis"))
    end
  end

  describe "índices de búsqueda" do
    test "existen los índices de trigramas", %{conn: _conn} do
      %{rows: rows} =
        Repo.query!(
          "SELECT indexname FROM pg_indexes WHERE tablename IN ('cie10_codes', 'cie10_substances') AND indexname LIKE '%trgm%'"
        )

      nombres = rows |> List.flatten() |> Enum.sort()

      assert nombres == [
               "cie10_codes_code_trgm_idx",
               "cie10_codes_description_trgm_idx",
               "cie10_substances_name_trgm_idx"
             ]
    end
  end

  describe "children/2 has_children" do
    test "flags children that have descendants", %{conn: conn} do
      Repo.insert!(%Cie10Code{
        code: "A01",
        description: "Fiebre tifoidea",
        type: "diagnosis",
        metadata: %{}
      })

      Repo.insert!(%Cie10Code{
        code: "A01.0",
        description: "Fiebre tifoidea sin mas",
        type: "diagnosis",
        metadata: %{}
      })

      Repo.insert!(%Cie10Code{
        code: "A01.00",
        description: "Subtipo",
        type: "diagnosis",
        metadata: %{}
      })

      body = conn |> get(~p"/api/cie10/codes/A01/children") |> json_response(200)
      assert [%{"code" => "A01.0", "has_children" => true}] = body["children"]

      body = conn |> get(~p"/api/cie10/codes/A01.0/children") |> json_response(200)
      assert [%{"code" => "A01.00", "has_children" => false}] = body["children"]
    end
  end

  describe "search/2" do
    test "returns results matching code prefix", %{conn: conn} do
      conn = get(conn, "/api/cie10/search?q=A00")
      %{"results" => results} = json_response(conn, 200)

      assert results != []
      codes = Enum.map(results, & &1["code"])
      assert "A00" in codes
    end

    test "returns results matching description substring", %{conn: conn} do
      conn = get(conn, "/api/cie10/search?q=cólera")
      %{"results" => results} = json_response(conn, 200)

      assert results != []
      descriptions = Enum.map(results, & &1["description"])
      assert Enum.any?(descriptions, &String.contains?(String.downcase(&1), "cólera"))
    end

    test "returns empty for query shorter than 2 chars", %{conn: conn} do
      conn = get(conn, "/api/cie10/search?q=A")
      %{"results" => results} = json_response(conn, 200)
      assert results == []
    end

    test "returns empty when no q param", %{conn: conn} do
      conn = get(conn, "/api/cie10/search")
      %{"results" => results} = json_response(conn, 200)
      assert results == []
    end

    test "filters by type=diagnosis", %{conn: conn} do
      conn = get(conn, "/api/cie10/search?q=A&type=diagnosis")
      %{"results" => results} = json_response(conn, 200)

      assert Enum.all?(results, &(&1["type"] == "diagnosis"))
    end

    test "filters by type=procedure", %{conn: conn} do
      conn = get(conn, "/api/cie10/search?q=0016&type=procedure")
      %{"results" => results} = json_response(conn, 200)

      assert Enum.all?(results, &(&1["type"] == "procedure"))
    end

    test "filters by type=chemical", %{conn: conn} do
      Repo.insert!(%Cie10Substance{name: "1-Propanol", codes: ["T51.3X1", "T51.3X2"]})

      conn = get(conn, "/api/cie10/search?q=Propanol&type=chemical")
      %{"results" => results} = json_response(conn, 200)

      assert [%{"type" => "chemical", "description" => "1-Propanol"}] = results
    end

    test "respects limit parameter", %{conn: conn} do
      conn = get(conn, "/api/cie10/search?q=A&limit=1")
      %{"results" => results} = json_response(conn, 200)

      assert length(results) <= 1
    end

    test "caps limit at 20", %{conn: conn} do
      conn = get(conn, "/api/cie10/search?q=A&limit=999")
      %{"results" => results} = json_response(conn, 200)

      assert length(results) <= 20
    end

    test "result includes code, description, type and metadata", %{conn: conn} do
      conn = get(conn, "/api/cie10/search?q=A00")
      %{"results" => [first | _]} = json_response(conn, 200)

      assert Map.has_key?(first, "code")
      assert Map.has_key?(first, "description")
      assert Map.has_key?(first, "type")
      assert Map.has_key?(first, "metadata")
    end

    test "code prefix matches are ranked before description matches", %{conn: conn} do
      conn = get(conn, "/api/cie10/search?q=A00")
      %{"results" => results} = json_response(conn, 200)

      first = hd(results)
      assert String.starts_with?(first["code"], "A00")
    end

    test "ignores unknown type filter", %{conn: conn} do
      conn = get(conn, "/api/cie10/search?q=A00&type=unknown")
      %{"results" => results} = json_response(conn, 200)

      assert is_list(results)
    end
  end

  describe "show/2" do
    test "returns code details for existing code", %{conn: conn} do
      conn = get(conn, "/api/cie10/codes/A00")
      %{"result" => result} = json_response(conn, 200)

      assert result["code"] == "A00"
      assert result["description"] == "Cólera"
      assert result["type"] == "diagnosis"
    end

    test "returns 404 for unknown code", %{conn: conn} do
      conn = get(conn, "/api/cie10/codes/ZZZZ99")
      assert json_response(conn, 404)["error"] == "Code not found"
    end

    test "lookup is case-insensitive (upcases the code)", %{conn: conn} do
      conn = get(conn, "/api/cie10/codes/a00")
      %{"result" => result} = json_response(conn, 200)

      assert result["code"] == "A00"
    end

    test "returns procedure with metadata", %{conn: conn} do
      conn = get(conn, "/api/cie10/codes/0016070")
      %{"result" => result} = json_response(conn, 200)

      assert result["type"] == "procedure"
      assert result["metadata"]["class_name"] == "Médico-Quirúrgica"
    end

    test "returns chemical with all_codes in metadata", %{conn: conn} do
      conn = get(conn, "/api/cie10/codes/T51.3X1")
      %{"result" => result} = json_response(conn, 200)

      assert result["type"] == "chemical"
      assert "T51.3X1" in result["metadata"]["all_codes"]
    end
  end

  describe "children/2" do
    test "returns children of a parent code", %{conn: conn} do
      conn = get(conn, "/api/cie10/codes/A00/children")
      %{"children" => children, "is_leaf" => is_leaf} = json_response(conn, 200)

      assert is_list(children)
      assert is_leaf == false
      codes = Enum.map(children, & &1["code"])
      assert "A00.0" in codes
    end

    test "returns is_leaf=true when code has no children", %{conn: conn} do
      conn = get(conn, "/api/cie10/codes/A00.0/children")
      %{"children" => children, "is_leaf" => is_leaf} = json_response(conn, 200)

      assert children == []
      assert is_leaf == true
    end

    test "returns is_leaf=true for completely unknown code", %{conn: conn} do
      conn = get(conn, "/api/cie10/codes/ZZZZ99/children")
      %{"children" => children, "is_leaf" => is_leaf} = json_response(conn, 200)

      assert children == []
      assert is_leaf == true
    end

    test "lookup is case-insensitive", %{conn: conn} do
      conn = get(conn, "/api/cie10/codes/a00/children")
      %{"children" => children} = json_response(conn, 200)

      codes = Enum.map(children, & &1["code"])
      assert "A00.0" in codes
    end

    test "children include is_virtual flag", %{conn: conn} do
      conn = get(conn, "/api/cie10/codes/A00/children")
      %{"children" => children} = json_response(conn, 200)

      assert Enum.all?(children, &Map.has_key?(&1, "is_virtual"))
    end

    test "existing child code has is_virtual=false", %{conn: conn} do
      conn = get(conn, "/api/cie10/codes/A00/children")
      %{"children" => children} = json_response(conn, 200)

      a000 = Enum.find(children, &(&1["code"] == "A00.0"))
      assert a000 != nil
      assert a000["is_virtual"] == false
    end
  end

  describe "Cie10Code.changeset/2" do
    test "rejects invalid type" do
      cs = Cie10Code.changeset(%Cie10Code{}, %{code: "Z99", description: "Test", type: "invalid"})
      refute cs.valid?
      assert cs.errors[:type] != nil
    end

    test "rejects missing required fields" do
      cs = Cie10Code.changeset(%Cie10Code{}, %{})
      refute cs.valid?
      assert cs.errors[:code] != nil
      assert cs.errors[:description] != nil
      assert cs.errors[:type] != nil
    end
  end

  describe "search/2: parámetros y filtros" do
    test "una consulta de menos de dos caracteres no busca", %{conn: conn} do
      assert json_response(get(conn, ~p"/api/cie10/search?q=A"), 200)["results"] == []
    end

    test "sin parámetro de búsqueda devuelve lista vacía", %{conn: conn} do
      assert json_response(get(conn, ~p"/api/cie10/search"), 200)["results"] == []
    end

    test "filtra por tipo de código", %{conn: conn} do
      resultados =
        json_response(get(conn, ~p"/api/cie10/search?q=Propanol&type=chemical"), 200)["results"]

      assert Enum.all?(resultados, &(&1["type"] == "chemical"))
    end

    test "un límite no numérico cae al valor por defecto en vez de fallar", %{conn: conn} do
      assert json_response(get(conn, ~p"/api/cie10/search?q=Cólera&limit=muchos"), 200)["results"]
    end

    test "respeta el límite indicado", %{conn: conn} do
      resultados = json_response(get(conn, ~p"/api/cie10/search?q=e&limit=1"), 200)["results"]
      assert length(resultados) <= 1
    end

    test "los comodines de SQL en la consulta se tratan como texto", %{conn: conn} do
      # Sin escapar, un '%' haría que la búsqueda devolviera el catálogo entero.
      resultados = json_response(get(conn, ~p"/api/cie10/search?q=%25"), 200)["results"]
      assert resultados == []
    end
  end

  describe "children/2: casos límite" do
    test "un código sin hijos se marca como hoja", %{conn: conn} do
      %App.Cie10Code{code: "Z99.9", type: "diagnosis", description: "Sin hijos", metadata: %{}}
      |> App.Repo.insert!()

      respuesta = json_response(get(conn, ~p"/api/cie10/codes/Z99.9/children"), 200)
      assert respuesta["is_leaf"] == true
      assert respuesta["children"] == []
    end

    test "un código inexistente también se considera hoja", %{conn: conn} do
      respuesta = json_response(get(conn, ~p"/api/cie10/codes/XYZ99/children"), 200)
      assert respuesta["is_leaf"] == true
    end
  end
end
