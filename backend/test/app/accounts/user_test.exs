defmodule App.Accounts.UserTest do
  use App.DataCase, async: true

  alias App.Accounts.User

  @attrs %{
    first_name: "Admin",
    last_name: "Test",
    username: "admin",
    email: "admin@example.com",
    password: "password123!"
  }

  test "el registro exige mayúscula en la contraseña" do
    changeset = User.registration_changeset(%User{}, @attrs)
    refute changeset.valid?
    assert %{password: ["auth.error_password_upper"]} = errors_on(changeset)
  end

  test "el seed del admin de prueba admite la contraseña por defecto" do
    changeset = User.seed_changeset(%User{}, @attrs)
    assert changeset.valid?
    assert changeset.changes.password_hash
  end
end
