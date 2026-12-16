defmodule AppWeb.AuthController do
  use AppWeb, :controller
  use OpenApiSpex.ControllerSpecs

  alias App.Accounts
  alias App.Translations
  alias App.Repo

  alias App.Projections.{
    ConversationProjection,
    MessageProjection,
    AnalysisCardProjection,
    PredictedCodeProjection,
    CodeSuggestionProjection
  }

  import Ecto.Query

  operation(:register,
    summary: "Registrar usuario",
    tags: ["Auth"],
    request_body:
      {"Datos de registro", "application/json",
       %OpenApiSpex.Schema{
         type: :object,
         properties: %{
           first_name: %OpenApiSpex.Schema{type: :string},
           last_name: %OpenApiSpex.Schema{type: :string},
           username: %OpenApiSpex.Schema{type: :string},
           email: %OpenApiSpex.Schema{type: :string, format: :email},
           password: %OpenApiSpex.Schema{type: :string, format: :password}
         },
         required: [:first_name, :last_name, :username, :email, :password]
       }, required: true},
    responses: [
      created:
        {"Usuario creado, pendiente de confirmación", "application/json",
         %OpenApiSpex.Schema{
           type: :object,
           properties: %{
             status: %OpenApiSpex.Schema{type: :string},
             message: %OpenApiSpex.Schema{type: :string}
           }
         }},
      unprocessable_entity:
        {"Errores de validación", "application/json",
         %OpenApiSpex.Schema{
           type: :object,
           properties: %{errors: %OpenApiSpex.Schema{type: :object}}
         }}
    ]
  )

  def register(conn, params) do
    locale = conn.assigns[:locale] || "es"

    attrs =
      params
      |> Map.take(["first_name", "last_name", "username", "email", "password"])
      |> Map.put("locale", locale)

    case Accounts.register_user(attrs) do
      {:ok, user} ->
        conn
        |> put_status(:created)
        |> json(%{
          status: "pending_confirmation",
          message: Translations.t(locale, "auth.check_email_body", email: user.email),
          user: %{email: user.email}
        })

      {:error, changeset} ->
        errors = translate_errors(changeset, locale)

        conn
        |> put_status(:unprocessable_entity)
        |> json(%{errors: errors})
    end
  end

  operation(:login,
    summary: "Login",
    tags: ["Auth"],
    request_body:
      {"Credenciales", "application/json",
       %OpenApiSpex.Schema{
         type: :object,
         properties: %{
           email: %OpenApiSpex.Schema{type: :string, format: :email},
           password: %OpenApiSpex.Schema{type: :string, format: :password}
         },
         required: [:email, :password]
       }, required: true},
    responses: [
      ok:
        {"Token JWT y datos del usuario", "application/json",
         %OpenApiSpex.Schema{
           type: :object,
           properties: %{
             token: %OpenApiSpex.Schema{type: :string},
             user: %OpenApiSpex.Schema{type: :object}
           }
         }},
      unauthorized:
        {"Credenciales inválidas", "application/json",
         %OpenApiSpex.Schema{
           type: :object,
           properties: %{error: %OpenApiSpex.Schema{type: :string}}
         }}
    ]
  )

  def login(conn, %{"email" => email, "password" => password}) do
    locale = conn.assigns[:locale] || "es"

    case Accounts.authenticate(email, password) do
      {:ok, user} ->
        token = AppWeb.SessionToken.sign(user.id)
        json(conn, %{token: token, user: format_user(user)})

      {:error, :email_not_confirmed} ->
        conn
        |> put_status(:forbidden)
        |> json(%{
          error: Translations.t(locale, "auth.error_not_confirmed"),
          code: "email_not_confirmed"
        })

      {:error, :invalid_credentials} ->
        conn
        |> put_status(:unauthorized)
        |> json(%{error: Translations.t(locale, "auth.error_invalid_credentials")})
    end
  end

  operation(:confirm,
    summary:
      "Confirmar email (POST: un GET con efectos lo disparan los prefetch de los clientes de correo)",
    tags: ["Auth"],
    request_body:
      {"Token de confirmación", "application/json",
       %OpenApiSpex.Schema{
         type: :object,
         properties: %{token: %OpenApiSpex.Schema{type: :string}},
         required: [:token]
       }, required: true},
    responses: [
      ok:
        {"Token y usuario confirmados", "application/json",
         %OpenApiSpex.Schema{
           type: :object,
           properties: %{
             token: %OpenApiSpex.Schema{type: :string},
             user: %OpenApiSpex.Schema{type: :object}
           }
         }},
      not_found:
        {"Token inválido", "application/json",
         %OpenApiSpex.Schema{
           type: :object,
           properties: %{error: %OpenApiSpex.Schema{type: :string}}
         }}
    ]
  )

  def confirm(conn, %{"token" => token}) when is_binary(token) do
    case Accounts.confirm_user(token) do
      {:ok, user} ->
        auth_token = AppWeb.SessionToken.sign(user.id)
        json(conn, %{token: auth_token, user: format_user(user)})

      {:error, :invalid_token} ->
        conn
        |> put_status(:not_found)
        |> json(%{error: "Token inválido o ya utilizado"})
    end
  end

  def confirm(conn, _params) do
    conn |> put_status(:not_found) |> json(%{error: "Token inválido o ya utilizado"})
  end

  operation(:resend_confirmation,
    summary: "Reenviar el correo de activación",
    tags: ["Auth"],
    request_body:
      {"Email", "application/json",
       %OpenApiSpex.Schema{
         type: :object,
         properties: %{email: %OpenApiSpex.Schema{type: :string, format: :email}},
         required: [:email]
       }, required: true},
    responses: [
      ok:
        {"Reenviado (o nada que reenviar)", "application/json",
         %OpenApiSpex.Schema{
           type: :object,
           properties: %{message: %OpenApiSpex.Schema{type: :string}}
         }},
      too_many_requests:
        {"Ya se reenvió hace menos de 5 minutos", "application/json",
         %OpenApiSpex.Schema{
           type: :object,
           properties: %{error: %OpenApiSpex.Schema{type: :string}}
         }}
    ]
  )

  def resend_confirmation(conn, params) do
    locale = conn.assigns[:locale] || "es"

    case Accounts.resend_confirmation(params["email"]) do
      :ok ->
        json(conn, %{message: Translations.t(locale, "auth.resend_sent")})

      {:error, :too_soon} ->
        conn
        |> put_status(:too_many_requests)
        |> json(%{error: Translations.t(locale, "auth.resend_too_soon")})
    end
  end

  operation(:forgot_password,
    summary: "Solicitar reset de contraseña",
    tags: ["Auth"],
    request_body:
      {"Email", "application/json",
       %OpenApiSpex.Schema{
         type: :object,
         properties: %{email: %OpenApiSpex.Schema{type: :string, format: :email}},
         required: [:email]
       }, required: true},
    responses: [
      ok:
        {"Enlace enviado (o nada que enviar)", "application/json",
         %OpenApiSpex.Schema{
           type: :object,
           properties: %{message: %OpenApiSpex.Schema{type: :string}}
         }},
      too_many_requests:
        {"Ya se pidió hace menos de 5 minutos", "application/json",
         %OpenApiSpex.Schema{
           type: :object,
           properties: %{error: %OpenApiSpex.Schema{type: :string}}
         }}
    ]
  )

  def forgot_password(conn, params) do
    locale = conn.assigns[:locale] || "es"

    case Accounts.request_password_reset(params["email"]) do
      :ok ->
        json(conn, %{message: Translations.t(locale, "auth.reset_sent")})

      {:error, :too_soon} ->
        conn
        |> put_status(:too_many_requests)
        |> json(%{error: Translations.t(locale, "auth.reset_too_soon")})
    end
  end

  operation(:reset_password,
    summary: "Fijar nueva contraseña con el token del correo (también activa la cuenta)",
    tags: ["Auth"],
    request_body:
      {"Token y nueva contraseña", "application/json",
       %OpenApiSpex.Schema{
         type: :object,
         properties: %{
           token: %OpenApiSpex.Schema{type: :string},
           password: %OpenApiSpex.Schema{type: :string, format: :password}
         },
         required: [:token, :password]
       }, required: true},
    responses: [
      ok:
        {"Contraseña cambiada; devuelve sesión", "application/json",
         %OpenApiSpex.Schema{
           type: :object,
           properties: %{
             token: %OpenApiSpex.Schema{type: :string},
             user: %OpenApiSpex.Schema{type: :object}
           }
         }},
      not_found:
        {"Token inválido o caducado", "application/json",
         %OpenApiSpex.Schema{
           type: :object,
           properties: %{error: %OpenApiSpex.Schema{type: :string}}
         }},
      unprocessable_entity:
        {"Contraseña no válida", "application/json",
         %OpenApiSpex.Schema{
           type: :object,
           properties: %{errors: %OpenApiSpex.Schema{type: :object}}
         }}
    ]
  )

  def reset_password(conn, params) do
    locale = conn.assigns[:locale] || "es"

    case Accounts.reset_password(params["token"], params["password"]) do
      {:ok, user} ->
        auth_token = AppWeb.SessionToken.sign(user.id)
        json(conn, %{token: auth_token, user: format_user(user)})

      {:error, :invalid_token} ->
        conn
        |> put_status(:not_found)
        |> json(%{error: Translations.t(locale, "auth.reset_invalid")})

      {:error, %Ecto.Changeset{} = changeset} ->
        errors = translate_errors(changeset, locale)
        conn |> put_status(:unprocessable_entity) |> json(%{errors: errors})
    end
  end

  operation(:session,
    summary: "Comprobar que el token es válido y devolver el id de usuario",
    tags: ["Auth"],
    security: [%{"bearer_auth" => []}],
    responses: [
      ok:
        {"Sesión válida", "application/json",
         %OpenApiSpex.Schema{
           type: :object,
           properties: %{user_id: %OpenApiSpex.Schema{type: :string}}
         }}
    ]
  )

  # Lo usa el proxy del frontend para distinguir usuarios logueados (otro límite de ritmo).
  def session(conn, _params), do: json(conn, %{user_id: conn.assigns[:current_user_id]})

  operation(:refresh,
    summary: "Renovar la sesión: devuelve un token nuevo si el actual sigue siendo válido",
    tags: ["Auth"],
    security: [%{"bearer_auth" => []}],
    responses: [
      ok:
        {"Token renovado", "application/json",
         %OpenApiSpex.Schema{
           type: :object,
           properties: %{token: %OpenApiSpex.Schema{type: :string}}
         }},
      unauthorized:
        {"Token caducado o inválido", "application/json",
         %OpenApiSpex.Schema{
           type: :object,
           properties: %{error: %OpenApiSpex.Schema{type: :string}}
         }}
    ]
  )

  def refresh(conn, _params) do
    if AppWeb.SessionToken.renewable?(conn.assigns[:session_started_at]) do
      token =
        AppWeb.SessionToken.sign(
          conn.assigns[:current_user_id],
          conn.assigns[:session_started_at]
        )

      json(conn, %{token: token})
    else
      conn |> put_status(:unauthorized) |> json(%{error: "Unauthorized"})
    end
  end

  operation(:update_locale,
    summary: "Actualizar idioma del usuario",
    tags: ["Auth"],
    security: [%{"bearer_auth" => []}],
    request_body:
      {"Locale", "application/json",
       %OpenApiSpex.Schema{
         type: :object,
         properties: %{
           locale: %OpenApiSpex.Schema{type: :string, enum: ["es", "en", "fr", "it", "de"]}
         },
         required: [:locale]
       }, required: true},
    responses: [
      ok:
        {"Locale actualizado", "application/json",
         %OpenApiSpex.Schema{
           type: :object,
           properties: %{locale: %OpenApiSpex.Schema{type: :string}}
         }}
    ]
  )

  def update_locale(conn, %{"locale" => locale}) do
    user_id = conn.assigns[:current_user_id]

    case Accounts.update_locale(user_id, locale) do
      {:ok, user} -> json(conn, %{locale: user.locale})
      {:error, _} -> conn |> put_status(:unprocessable_entity) |> json(%{error: "Invalid locale"})
    end
  end

  operation(:export,
    summary: "Exportar datos del usuario (RGPD Art. 20)",
    tags: ["Auth"],
    security: [%{"bearer_auth" => []}],
    responses: [
      ok: {"Datos exportados", "application/json", %OpenApiSpex.Schema{type: :object}}
    ]
  )

  def export(conn, _params) do
    user_id = conn.assigns.current_user_id
    user = Accounts.get_user(user_id)

    conversations =
      Repo.all(
        from c in ConversationProjection,
          where: c.user_id == ^user_id,
          order_by: [asc: c.started_at],
          preload: [:messages, :predicted_codes]
      )

    data = %{
      user: format_user(user),
      conversations:
        Enum.map(conversations, fn c ->
          %{
            conversation_id: c.conversation_id,
            started_at: c.started_at,
            status: c.status,
            deleted_at: c.deleted_at,
            messages: Enum.map(c.messages, &format_message/1),
            predicted_codes: Enum.map(c.predicted_codes, &format_code/1)
          }
        end),
      exported_at: DateTime.utc_now()
    }

    conn
    |> put_resp_header("content-disposition", "attachment; filename=\"datos_usuario.json\"")
    |> json(data)
  end

  operation(:delete_account,
    summary: "Eliminar cuenta y todos los datos (RGPD Art. 17)",
    tags: ["Auth"],
    security: [%{"bearer_auth" => []}],
    responses: [
      ok: {"Cuenta eliminada", "application/json", %OpenApiSpex.Schema{type: :object}},
      not_found: {"Usuario no encontrado", "application/json", %OpenApiSpex.Schema{type: :object}}
    ]
  )

  def delete_account(conn, _params) do
    user_id = conn.assigns.current_user_id

    case Accounts.get_user(user_id) do
      nil ->
        conn |> put_status(:not_found) |> json(%{error: "User not found"})

      user ->
        Repo.transaction(fn ->
          conv_ids =
            from(c in ConversationProjection, where: c.user_id == ^user_id, select: c.id)
            |> Repo.all()

          from(r in CodeSuggestionProjection, where: r.conversation_id in ^conv_ids)
          |> Repo.delete_all()

          from(r in PredictedCodeProjection, where: r.conversation_id in ^conv_ids)
          |> Repo.delete_all()

          from(r in AnalysisCardProjection, where: r.conversation_id in ^conv_ids)
          |> Repo.delete_all()

          from(r in MessageProjection, where: r.conversation_id in ^conv_ids) |> Repo.delete_all()
          from(c in ConversationProjection, where: c.user_id == ^user_id) |> Repo.delete_all()
          Repo.delete!(user)
        end)

        json(conn, %{ok: true})
    end
  end

  defp format_message(m), do: %{content: m.content, timestamp: m.timestamp, type: m.message_type}

  defp format_code(c), do: %{cie10_code: c.cie10_code, status: c.status, reasoning: c.reasoning}

  defp format_user(user) do
    %{
      id: user.id,
      first_name: user.first_name,
      last_name: user.last_name,
      username: user.username,
      email: user.email,
      locale: user.locale
    }
  end

  defp translate_errors(changeset, locale) do
    Ecto.Changeset.traverse_errors(changeset, fn
      {"auth." <> _ = key, _opts} -> Translations.t(locale, key)
      {msg, _opts} -> msg
    end)
  end
end
