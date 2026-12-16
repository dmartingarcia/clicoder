defmodule App.TranslationsTest do
  use ExUnit.Case, async: true

  alias App.Translations

  describe "t/3 - key lookup" do
    test "resolves a 2-level key in Spanish" do
      assert Translations.t("es", "auth.login") == "Iniciar sesión"
    end

    test "resolves a 2-level key in English" do
      assert Translations.t("en", "auth.login") == "Sign in"
    end

    test "resolves a 3-level key in Spanish" do
      assert Translations.t("es", "email.confirmations.cta") == "Confirmar cuenta"
    end

    test "resolves a 3-level key in English" do
      assert Translations.t("en", "email.confirmations.cta") == "Confirm account"
    end

    test "returns the key itself when not found" do
      assert Translations.t("es", "nonexistent.key.here") == "nonexistent.key.here"
    end

    test "falls back to default locale for unsupported locale" do
      assert Translations.t("xx", "auth.login") == Translations.t("es", "auth.login")
    end
  end

  describe "t/3 - interpolation" do
    test "interpolates name variables in greeting" do
      result =
        Translations.t("es", "email.confirmations.greeting",
          first_name: "Ana",
          last_name: "García"
        )

      assert result == "Bienvenido/a, Ana García"
    end

    test "interpolates app_title in intro" do
      result = Translations.t("es", "email.confirmations.intro", app_title: "Mi App")
      assert result == "Gracias por registrarte en el Mi App."
    end

    test "leaves unreplaced placeholders when var is missing" do
      result = Translations.t("es", "email.confirmations.greeting", first_name: "Ana")
      assert result =~ "{last_name}"
      assert result =~ "Ana"
    end

    test "no interpolation with empty vars" do
      raw = Translations.t("es", "email.confirmations.greeting", [])
      assert raw =~ "{first_name}"
    end
  end

  describe "locales y claves de error" do
    @locales ~w(es en fr it de)
    @error_keys ~w(
      auth.error_password_short auth.error_password_upper auth.error_password_symbol
      auth.error_password_long auth.error_email_invalid auth.error_email_taken
      auth.error_username_format auth.error_username_short auth.error_username_taken
    )

    test "los cinco idiomas están soportados" do
      assert Enum.sort(Translations.supported_locales()) == Enum.sort(@locales)
    end

    test "cada clave de error existe en todos los idiomas" do
      for locale <- @locales, key <- @error_keys do
        refute Translations.t(locale, key) == key, "falta #{key} en #{locale}"
      end
    end

    test "cada idioma tiene su propia traducción, no la de es" do
      for key <- @error_keys, locale <- @locales -- ["es"] do
        refute Translations.t(locale, key) == Translations.t("es", key),
               "#{key} sin traducir en #{locale}"
      end
    end

    test "eliminar definitivamente está traducido en todos los idiomas" do
      for locale <- @locales,
          key <- ~w(sidebar.purge sidebar.purge_confirm errors.purge_failed) do
        refute Translations.t(locale, key) == key, "falta #{key} en #{locale}"
      end

      for key <- ~w(sidebar.purge sidebar.purge_confirm errors.purge_failed),
          locale <- @locales -- ["es"] do
        refute Translations.t(locale, key) == Translations.t("es", key),
               "#{key} sin traducir en #{locale}"
      end
    end

    test "todos los idiomas tienen las mismas claves que es" do
      keys = fn locale ->
        {:ok, data} =
          YamlElixir.read_from_file(Application.app_dir(:app, "priv/translations/#{locale}.yml"))

        flatten(data, "") |> Enum.sort()
      end

      expected = keys.("es")

      for locale <- @locales -- ["es"] do
        assert keys.(locale) == expected, "claves distintas en #{locale}"
      end
    end

    test "los textos de las fichas llevan los mismos marcadores en todos los idiomas" do
      texts = fn locale ->
        {:ok, data} =
          YamlElixir.read_from_file(Application.app_dir(:app, "priv/translations/#{locale}.yml"))

        data["cie10"]
        |> Enum.filter(fn {k, _} -> String.starts_with?(k, "about_") end)
        |> Map.new()
      end

      placeholders = fn text ->
        ~r/\{(\w+)\}/
        |> Regex.scan(text, capture: :all_but_first)
        |> List.flatten()
        |> Enum.sort()
      end

      expected = %{
        "about_parent" => ["parent"],
        "about_children_one" => ["sample"],
        "about_children_many" => ["count", "more", "sample"],
        "about_chapter" => ["chapter", "range"],
        "about_leaf" => [],
        "about_more" => [],
        "about_no_principal" => [],
        "about_poa_exempt" => [],
        "about_gender_f" => [],
        "about_gender_m" => [],
        "about_maternity" => []
      }

      for locale <- @locales do
        found = texts.(locale)
        assert Map.keys(found) |> Enum.sort() == Map.keys(expected) |> Enum.sort()

        for {key, vars} <- expected do
          assert placeholders.(found[key]) == vars,
                 "#{locale}: #{key} debe llevar exactamente #{inspect(vars)}"
        end
      end
    end

    test "hay un nombre de capítulo por cada uno de los 22 capítulos, traducido" do
      for n <- 1..22, locale <- @locales do
        key = "cie10.chapter_#{n}"
        value = Translations.t(locale, key)
        refute value == key, "falta #{key} en #{locale}"

        if locale != "es" and n not in [2],
          do: refute(value == Translations.t("es", key), "#{key} sin traducir en #{locale}")
      end
    end

    test "las frases de las fichas están traducidas, no copiadas del español" do
      keys = ~w(about_parent about_children_one about_children_many about_leaf about_no_principal
                about_poa_exempt about_gender_f about_gender_m about_maternity about_chapter)

      for key <- keys, locale <- @locales -- ["es"] do
        refute Translations.t(locale, "cie10." <> key) == Translations.t("es", "cie10." <> key),
               "cie10.#{key} sin traducir en #{locale}"
      end
    end

    defp flatten(map, prefix) when is_map(map) do
      Enum.flat_map(map, fn {k, v} ->
        flatten(v, if(prefix == "", do: k, else: prefix <> "." <> k))
      end)
    end

    defp flatten(_value, prefix), do: [prefix]
  end
end
