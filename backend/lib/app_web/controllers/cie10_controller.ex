defmodule AppWeb.Cie10Controller do
  use AppWeb, :controller
  use OpenApiSpex.ControllerSpecs

  import Ecto.Query, only: [from: 2, dynamic: 1, dynamic: 2]
  alias App.Repo
  alias App.Cie10Code
  alias App.Cie10Substance

  @max_results 20
  @default_results 10
  @max_page_size 50_000
  @default_page_size 5_000

  operation(:search,
    summary: "Buscar códigos CIE-10",
    tags: ["CIE-10"],
    parameters: [
      OpenApiSpex.Operation.parameter(
        :q,
        :query,
        :string,
        "Texto a buscar (código o descripción)",
        required: true
      ),
      OpenApiSpex.Operation.parameter(
        :limit,
        :query,
        :integer,
        "Número máximo de resultados (1-#{@max_results})",
        example: 10
      ),
      OpenApiSpex.Operation.parameter(:type, :query, :string, "Filtrar por tipo",
        schema: %OpenApiSpex.Schema{type: :string, enum: ["diagnosis", "procedure", "chemical"]}
      )
    ],
    responses: [
      ok:
        {"Resultados de búsqueda", "application/json",
         %OpenApiSpex.Schema{
           type: :object,
           properties: %{
             results: %OpenApiSpex.Schema{
               type: :array,
               items: %OpenApiSpex.Schema{
                 type: :object,
                 properties: %{
                   code: %OpenApiSpex.Schema{type: :string},
                   description: %OpenApiSpex.Schema{type: :string},
                   type: %OpenApiSpex.Schema{type: :string},
                   metadata: %OpenApiSpex.Schema{type: :object}
                 }
               }
             }
           }
         }}
    ]
  )

  def search(conn, %{"q" => q} = params) do
    q_trimmed = String.trim(q)

    if byte_size(q_trimmed) < 2 do
      json(conn, %{results: []})
    else
      limit = parse_limit(params["limit"])
      type_filter = params["type"]

      results = run_search(q_trimmed, limit, type_filter)
      json(conn, %{results: Enum.map(results, &format_result/1)})
    end
  end

  def search(conn, _params), do: json(conn, %{results: []})

  operation(:index,
    summary: "Listar códigos CIE-10 (paginado, para el sitemap)",
    tags: ["CIE-10"],
    parameters: [
      OpenApiSpex.Operation.parameter(:page, :query, :integer, "Página (desde 1)", example: 1),
      OpenApiSpex.Operation.parameter(
        :per_page,
        :query,
        :integer,
        "Códigos por página (1-#{@max_page_size})",
        example: @default_page_size
      )
    ],
    security: [],
    responses: [
      ok:
        {"Página de códigos", "application/json",
         %OpenApiSpex.Schema{
           type: :object,
           properties: %{
             codes: %OpenApiSpex.Schema{type: :array, items: %OpenApiSpex.Schema{type: :object}},
             page: %OpenApiSpex.Schema{type: :integer},
             per_page: %OpenApiSpex.Schema{type: :integer},
             total: %OpenApiSpex.Schema{type: :integer},
             total_pages: %OpenApiSpex.Schema{type: :integer}
           }
         }}
    ]
  )

  def index(conn, params) do
    if sitemap_authorized?(conn) do
      render_index(conn, params)
    else
      conn |> put_status(:forbidden) |> json(%{error: "Forbidden"})
    end
  end

  # Listado completo de códigos: solo para el sitemap del frontend (server a server), con un token
  # propio, distinto del admin. Sin token configurado se deniega siempre, para no ofrecerlo a scrapers.
  defp sitemap_authorized?(conn) do
    expected = Application.get_env(:app, :sitemap_token)
    given = conn |> get_req_header("x-sitemap-token") |> List.first()

    is_binary(expected) and expected != "" and is_binary(given) and
      Plug.Crypto.secure_compare(expected, given)
  end

  defp render_index(conn, params) do
    per_page = parse_int(params["per_page"], @default_page_size, 1, @max_page_size)
    page = parse_int(params["page"], 1, 1, 1_000_000)
    total = Repo.aggregate(Cie10Code, :count)

    codes =
      from(c in Cie10Code,
        select: %{code: c.code, updated_at: c.updated_at},
        order_by: c.code,
        limit: ^per_page,
        offset: ^((page - 1) * per_page)
      )
      |> Repo.all()

    json(conn, %{
      codes: codes,
      page: page,
      per_page: per_page,
      total: total,
      total_pages: max(div(total + per_page - 1, per_page), 1)
    })
  end

  operation(:show,
    summary: "Obtener código CIE-10",
    tags: ["CIE-10"],
    parameters: [
      OpenApiSpex.Operation.parameter(:code, :path, :string, "Código CIE-10",
        required: true,
        example: "J18.9"
      )
    ],
    responses: [
      ok:
        {"Código encontrado", "application/json",
         %OpenApiSpex.Schema{
           type: :object,
           properties: %{result: %OpenApiSpex.Schema{type: :object}}
         }},
      not_found:
        {"Código no encontrado", "application/json",
         %OpenApiSpex.Schema{
           type: :object,
           properties: %{error: %OpenApiSpex.Schema{type: :string}}
         }}
    ]
  )

  def show(conn, %{"code" => code}) do
    case Repo.get_by(Cie10Code, code: String.upcase(code)) do
      nil ->
        conn
        |> put_status(:not_found)
        |> json(%{error: "Code not found"})

      entry ->
        result = entry |> format_result() |> Map.put(:substances, substances_for(entry.code))
        json(conn, %{result: result})
    end
  end

  operation(:children,
    summary: "Hijos de un código CIE-10",
    tags: ["CIE-10"],
    parameters: [
      OpenApiSpex.Operation.parameter(:code, :path, :string, "Código padre",
        required: true,
        example: "J18"
      )
    ],
    responses: [
      ok:
        {"Lista de hijos", "application/json",
         %OpenApiSpex.Schema{
           type: :object,
           properties: %{
             children: %OpenApiSpex.Schema{
               type: :array,
               items: %OpenApiSpex.Schema{type: :object}
             },
             is_leaf: %OpenApiSpex.Schema{type: :boolean}
           }
         }}
    ]
  )

  def children(conn, %{"code" => code}) do
    prefix = String.upcase(code)
    like_pattern = "#{sanitize(prefix)}%"

    child_codes =
      from(c in Cie10Code,
        where: ilike(c.code, ^like_pattern) and c.code != ^prefix,
        select: c.code,
        order_by: c.code
      )
      |> Repo.all()

    if child_codes == [] do
      json(conn, %{children: [], is_leaf: true})
    else
      next_len =
        child_codes
        |> Enum.map(&String.length/1)
        |> Enum.min()

      child_prefixes =
        child_codes
        |> Enum.map(&String.slice(&1, 0, next_len))
        |> Enum.uniq()
        |> Enum.sort()

      existing =
        from(c in Cie10Code,
          where: c.code in ^child_prefixes,
          order_by: c.code
        )
        |> Repo.all()

      existing_map = Map.new(existing, &{&1.code, &1})

      children_result =
        Enum.map(child_prefixes, fn cp ->
          case Map.get(existing_map, cp) do
            nil -> %{code: cp, description: nil, type: nil, metadata: nil, is_virtual: true}
            entry -> entry |> format_result() |> Map.put(:is_virtual, false)
          end
          |> Map.put(:has_children, has_descendants?(child_codes, cp))
        end)

      json(conn, %{children: children_result, is_leaf: false})
    end
  end

  @accent_map %{"á" => "a", "é" => "e", "í" => "i", "ó" => "o", "ú" => "u", "ü" => "u"}
  @max_words 6

  defp fold_accents(s) do
    s |> String.downcase() |> String.replace(Map.keys(@accent_map), &Map.fetch!(@accent_map, &1))
  end

  defp words_match(q, field) do
    q
    |> fold_accents()
    |> String.split(~r/\s+/, trim: true)
    |> Enum.take(@max_words)
    |> Enum.reduce(dynamic(true), fn word, acc ->
      pattern = "%#{sanitize(word)}%"

      dynamic(
        [r],
        ^acc and
          fragment(
            "translate(lower(?), 'áéíóúü', 'aeiouu') LIKE ?",
            field(r, ^field),
            ^pattern
          )
      )
    end)
  end

  defp run_search(q, limit, type_filter) do
    type = if type_filter in ~w(diagnosis procedure chemical), do: type_filter

    codes = if type in [nil, "diagnosis", "procedure"], do: search_codes(q, limit, type), else: []
    substances = if type in [nil, "chemical"], do: search_substances(q, limit), else: []

    folded = fold_accents(String.trim(q))

    {by_name, others} =
      Enum.split_with(substances, &String.starts_with?(fold_accents(&1.name), folded))

    [
      Enum.map(by_name, &format_substance/1),
      Enum.map(codes, &format_result/1),
      Enum.map(others, &format_substance/1)
    ]
    |> Enum.concat()
    |> Enum.take(limit)
  end

  defp search_codes(q, limit, type) do
    prefix = "#{sanitize(q)}%"
    matches = dynamic([c], ilike(c.code, ^prefix) or ^words_match(q, :description))

    base =
      from c in Cie10Code,
        where: ^matches,
        order_by: [
          asc: fragment("CASE WHEN ? ILIKE ? THEN 0 ELSE 1 END", c.code, ^prefix),
          asc: fragment("length(?)", c.code),
          asc: c.code
        ],
        limit: ^limit

    Repo.all(if type, do: from(c in base, where: c.type == ^type), else: base)
  end

  defp search_substances(q, limit) do
    Repo.all(
      from s in Cie10Substance,
        where: ^words_match(q, :name),
        order_by: [asc: fragment("length(?)", s.name), asc: s.name],
        limit: ^limit
    )
  end

  defp substances_for(code) do
    Repo.all(
      from s in Cie10Substance,
        where: fragment("? = ANY(?)", ^code, s.codes),
        order_by: fragment("lower(?)", s.name),
        select: s.name
    )
  end

  defp format_substance(s) do
    %{
      code: List.first(s.codes),
      description: s.name,
      type: "chemical",
      metadata: %{all_codes: s.codes, notes: s.notes}
    }
  end

  defp format_result(entry) do
    %{
      code: entry.code,
      description: entry.description,
      type: entry.type,
      metadata: entry.metadata
    }
  end

  defp parse_limit(nil), do: @default_results

  defp parse_limit(s) when is_binary(s) do
    case Integer.parse(s) do
      {n, ""} -> min(max(n, 1), @max_results)
      _ -> @default_results
    end
  end

  defp has_descendants?(codes, prefix) do
    Enum.any?(codes, &(String.starts_with?(&1, prefix) and &1 != prefix))
  end

  defp parse_int(nil, default, _min, _max), do: default

  defp parse_int(s, default, min_v, max_v) when is_binary(s) do
    case Integer.parse(s) do
      {n, ""} -> min(max(n, min_v), max_v)
      _ -> default
    end
  end

  defp sanitize(s), do: String.replace(s, ~r/[%_]/, "\\\\\\0")
end
