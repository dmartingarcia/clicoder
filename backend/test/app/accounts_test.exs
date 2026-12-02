defmodule App.AccountsTest do
  use App.DataCase, async: true

  alias App.Accounts
  alias App.Fixtures

  describe "register_user/1" do
    test "creates a confirmed-pending user with valid attrs" do
      attrs = %{
        "first_name" => "Ana",
        "last_name" => "García",
        "username" => "anagarcia",
        "email" => "ana@example.com",
        "password" => "secretpass123A!"
      }

      assert {:ok, user} = Accounts.register_user(attrs)
      assert user.email == "ana@example.com"
      assert user.username == "anagarcia"
      assert user.password_hash != nil
      assert user.confirmation_token != nil
      assert user.confirmed_at == nil
    end

    test "hashes the password" do
      attrs = %{
        "first_name" => "A",
        "last_name" => "B",
        "username" => "abuser",
        "email" => "ab@example.com",
        "password" => "plaintextpass123A!"
      }

      {:ok, user} = Accounts.register_user(attrs)
      refute user.password_hash == "plaintextpass123A!"
    end

    test "returns error on duplicate email" do
      existing = Fixtures.user_fixture()

      attrs = %{
        "first_name" => "Other",
        "last_name" => "User",
        "username" => "otherusername",
        "email" => existing.email,
        "password" => "password12345A!"
      }

      assert {:error, changeset} = Accounts.register_user(attrs)
      assert %{email: ["auth.error_email_taken"]} = errors_on(changeset)
    end

    test "returns error on duplicate username" do
      existing = Fixtures.user_fixture()

      attrs = %{
        "first_name" => "Other",
        "last_name" => "User",
        "username" => existing.username,
        "email" => "unique@example.com",
        "password" => "password12345A!"
      }

      assert {:error, changeset} = Accounts.register_user(attrs)
      assert %{username: ["auth.error_username_taken"]} = errors_on(changeset)
    end

    test "returns error with invalid email format" do
      attrs = %{
        "first_name" => "A",
        "last_name" => "B",
        "username" => "validuser",
        "email" => "notanemail",
        "password" => "password12345A!"
      }

      assert {:error, changeset} = Accounts.register_user(attrs)
      assert %{email: _} = errors_on(changeset)
    end

    test "returns error with password too short" do
      attrs = %{
        "first_name" => "A",
        "last_name" => "B",
        "username" => "validuser2",
        "email" => "valid2@example.com",
        "password" => "12345"
      }

      assert {:error, changeset} = Accounts.register_user(attrs)
      assert %{password: _} = errors_on(changeset)
    end

    test "returns error with username containing special chars" do
      attrs = %{
        "first_name" => "A",
        "last_name" => "B",
        "username" => "bad user!",
        "email" => "valid3@example.com",
        "password" => "password12345A!"
      }

      assert {:error, changeset} = Accounts.register_user(attrs)
      assert %{username: _} = errors_on(changeset)
    end
  end

  describe "confirm_user/1" do
    test "confirms a user with a valid token" do
      user = Fixtures.unconfirmed_user_fixture()
      assert user.confirmed_at == nil
      assert user.confirmation_token != nil

      assert {:ok, confirmed} = Accounts.confirm_user(user.confirmation_token)
      assert confirmed.confirmed_at != nil
      assert confirmed.confirmation_token == nil
    end

    test "returns error for invalid token" do
      assert {:error, :invalid_token} = Accounts.confirm_user("invalid-token")
    end

    test "returns error for already-used token" do
      user = Fixtures.unconfirmed_user_fixture()
      {:ok, _} = Accounts.confirm_user(user.confirmation_token)
      assert {:error, :invalid_token} = Accounts.confirm_user(user.confirmation_token)
    end
  end

  describe "authenticate/2" do
    test "returns user with valid credentials" do
      user = Fixtures.user_fixture(%{"password" => "mypassword1234A!"})
      assert {:ok, authenticated} = Accounts.authenticate(user.email, "mypassword1234A!")
      assert authenticated.id == user.id
    end

    test "returns error for wrong password" do
      user = Fixtures.user_fixture()
      assert {:error, :invalid_credentials} = Accounts.authenticate(user.email, "wrongpassword")
    end

    test "returns error for unconfirmed user" do
      user = Fixtures.unconfirmed_user_fixture()
      assert {:error, :email_not_confirmed} = Accounts.authenticate(user.email, "password12345A!")
    end

    test "returns error for nonexistent email" do
      assert {:error, :invalid_credentials} =
               Accounts.authenticate("nobody@example.com", "password")
    end
  end

  describe "get_user_by_email/1" do
    test "returns user when exists" do
      user = Fixtures.user_fixture()
      assert found = Accounts.get_user_by_email(user.email)
      assert found.id == user.id
    end

    test "returns nil when not found" do
      assert Accounts.get_user_by_email("missing@example.com") == nil
    end
  end

  describe "get_user/1" do
    test "returns user by id" do
      user = Fixtures.user_fixture()
      assert found = Accounts.get_user(user.id)
      assert found.id == user.id
    end

    test "returns nil for unknown id" do
      assert Accounts.get_user(Ecto.UUID.generate()) == nil
    end
  end

  describe "update_locale/2" do
    test "updates locale for existing user" do
      user = Fixtures.user_fixture(%{"locale" => "es"})
      assert {:ok, updated} = Accounts.update_locale(user.id, "en")
      assert updated.locale == "en"
    end

    test "returns error for unknown user" do
      assert {:error, :not_found} = Accounts.update_locale(Ecto.UUID.generate(), "en")
    end
  end

  describe "password reset" do
    import Swoosh.TestAssertions

    defp reset_token_from_email do
      assert_receive {:email, email}, 1000
      [_, token] = Regex.run(~r/reset-password\?token=([\w-]+)/, email.text_body)
      token
    end

    test "request for unknown email returns :ok and sends nothing" do
      assert :ok = Accounts.request_password_reset("nadie@example.com")
      refute_email_sent()
    end

    test "second request within 5 minutes sends nothing" do
      user = Fixtures.user_fixture()
      assert :ok = Accounts.request_password_reset(user.email)
      assert_receive {:email, _}, 1000
      assert {:error, :too_soon} = Accounts.request_password_reset(user.email)
      refute_email_sent()
    end

    test "rejects password over 72 bytes" do
      user = Fixtures.user_fixture()
      Accounts.request_password_reset(user.email)
      token = reset_token_from_email()

      assert {:error, %Ecto.Changeset{}} =
               Accounts.reset_password(token, String.duplicate("a", 73))
    end

    test "reset changes password, consumes token and token is single-use" do
      user = Fixtures.user_fixture()
      assert :ok = Accounts.request_password_reset(user.email)
      token = reset_token_from_email()

      assert {:ok, _} = Accounts.reset_password(token, "nuevacontrasena123A!")
      assert {:ok, _} = Accounts.authenticate(user.email, "nuevacontrasena123A!")
      assert {:error, :invalid_token} = Accounts.reset_password(token, "otracontrasena123")
    end

    test "reset activates an unconfirmed account" do
      user = Fixtures.unconfirmed_user_fixture()
      assert :ok = Accounts.request_password_reset(user.email)
      token = reset_token_from_email()

      assert {:ok, updated} = Accounts.reset_password(token, "nuevacontrasena123A!")
      assert updated.confirmed_at != nil
      assert updated.confirmation_token == nil
      assert {:ok, _} = Accounts.authenticate(user.email, "nuevacontrasena123A!")
    end

    test "rejects short password and keeps token valid" do
      user = Fixtures.user_fixture()
      Accounts.request_password_reset(user.email)
      token = reset_token_from_email()

      assert {:error, %Ecto.Changeset{}} = Accounts.reset_password(token, "corta")
      assert {:ok, _} = Accounts.reset_password(token, "nuevacontrasena123A!")
    end

    test "rejects expired token" do
      user = Fixtures.user_fixture()
      Accounts.request_password_reset(user.email)
      token = reset_token_from_email()

      old = DateTime.utc_now() |> DateTime.add(-7200) |> DateTime.truncate(:second)
      user |> Ecto.Changeset.change(reset_sent_at: old) |> App.Repo.update!()

      assert {:error, :invalid_token} = Accounts.reset_password(token, "nuevacontrasena123A!")
    end
  end

  describe "resend_confirmation/1" do
    import Swoosh.TestAssertions

    test "reenvia a cuenta sin confirmar" do
      user = Fixtures.unconfirmed_user_fixture()
      assert :ok = Accounts.resend_confirmation(user.email)
      assert_receive {:email, email}, 1000
      assert email.text_body =~ user.confirmation_token
    end

    test "un segundo reenvio dentro de 5 minutos se ignora, y pasado el plazo vuelve a enviar" do
      user = Fixtures.unconfirmed_user_fixture()
      # Alta reciente: ya cuenta como envio.
      user
      |> Ecto.Changeset.change(
        confirmation_sent_at: DateTime.utc_now() |> DateTime.truncate(:second)
      )
      |> App.Repo.update!()

      assert {:error, :too_soon} = Accounts.resend_confirmation(user.email)
      refute_email_sent()

      old = DateTime.utc_now() |> DateTime.add(-301) |> DateTime.truncate(:second)
      user |> Ecto.Changeset.change(confirmation_sent_at: old) |> App.Repo.update!()
      assert :ok = Accounts.resend_confirmation(user.email)
      assert_receive {:email, _}, 1000

      assert {:error, :too_soon} = Accounts.resend_confirmation(user.email)
      refute_email_sent()
    end

    test "no envia a confirmadas ni inexistentes" do
      user = Fixtures.user_fixture()
      assert :ok = Accounts.resend_confirmation(user.email)
      assert :ok = Accounts.resend_confirmation("nadie@example.com")
      refute_email_sent()
    end
  end
end
