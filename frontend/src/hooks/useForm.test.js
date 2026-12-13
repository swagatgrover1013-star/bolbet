import { act, renderHook } from "@testing-library/react";
import { useForm } from "./useForm";
import { validateLogin } from "../utils/validators";

const setup = onSubmit => renderHook(() => useForm({
  initialValues: { username: "", password: "" },
  validate: validateLogin,
  onSubmit
}));

const change = (result, name, value) => act(() => result.current.handleChange({ target: { name, value, type: "text" } }));

describe("useForm", () => {
  test("errors stay hidden until a field is touched or submit is tried", async () => {
    const onSubmit = jest.fn();
    const { result } = setup(onSubmit);
    expect(result.current.isValid).toBe(false);
    expect(result.current.showError("username")).toBeUndefined();

    await act(() => result.current.handleSubmit());
    expect(onSubmit).not.toHaveBeenCalled();
    expect(result.current.showError("username")).toBe("Enter your username.");
  });

  test("blur marks one field as touched", () => {
    const { result } = setup(jest.fn());
    act(() => result.current.handleBlur({ target: { name: "password" } }));
    expect(result.current.showError("password")).toBe("Enter your password.");
    expect(result.current.showError("username")).toBeUndefined();
  });

  test("valid values are submitted, and reset clears the form", async () => {
    const onSubmit = jest.fn().mockResolvedValue();
    const { result } = setup(onSubmit);
    change(result, "username", "meera");
    change(result, "password", "secret");
    expect(result.current.isValid).toBe(true);

    await act(() => result.current.handleSubmit());
    expect(onSubmit).toHaveBeenCalledWith({ username: "meera", password: "secret" });
    expect(result.current.submitting).toBe(false);

    act(() => result.current.reset());
    expect(result.current.values).toEqual({ username: "", password: "" });
  });
});
