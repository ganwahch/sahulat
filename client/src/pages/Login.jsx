import { useForm } from "react-hook-form";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, Link } from "react-router-dom";
import { useEffect } from "react";
import toast from "react-hot-toast";
import { loginUser } from "../features/auth/authSlice";

export default function Login() {
  const { register, handleSubmit } = useForm();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { token, status, error } = useSelector((s) => s.auth);

  // Already logged in? Go home.
  useEffect(() => { if (token) navigate("/"); }, [token, navigate]);

  const onSubmit = async (values) => {
    const res = await dispatch(loginUser(values));
    if (loginUser.fulfilled.match(res)) {
      toast.success("Welcome back!");
      navigate("/");
    } else {
      toast.error(res.payload || "Login failed");
    }
  };

  return (
    <div className="mx-auto max-w-md animate-slideUp pt-6">
      <h1 className="mb-1 text-3xl font-extrabold text-gradient">Welcome back</h1>
      <p className="mb-4 text-sm text-muted">Sign in to your Sahulat account.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4 animate-scaleIn">
        <div>
          <label className="label">Email</label>
          <input className="input" type="email" {...register("email", { required: true })} />
        </div>
        <div>
          <label className="label">Password</label>
          <input className="input" type="password" {...register("password", { required: true })} />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="btn-primary w-full" disabled={status === "loading"}>
          {status === "loading" ? "Signing in..." : "Login"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-muted">
        No account? <Link to="/register" className="font-medium text-brand-blue">Sign up</Link>
      </p>

      {/* Seeded demo accounts for quick testing during the demo. */}
      <div className="mt-4 rounded-lg surface-sunken p-3 text-xs text-muted">
        <p className="font-semibold">Demo logins (password = Role@123):</p>
        <p>admin@sahulat.pk · customer@sahulat.pk · provider@sahulat.pk</p>
      </div>
    </div>
  );
}
