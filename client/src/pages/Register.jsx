import { useForm } from "react-hook-form";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, Link } from "react-router-dom";
import { useEffect } from "react";
import toast from "react-hot-toast";
import { registerUser } from "../features/auth/authSlice";

export default function Register() {
  const { register, handleSubmit, watch } = useForm({ defaultValues: { role: "customer" } });
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { token, status } = useSelector((s) => s.auth);
  const role = watch("role");

  useEffect(() => { if (token) navigate("/"); }, [token, navigate]);

  const onSubmit = async (values) => {
    const res = await dispatch(registerUser(values));
    if (registerUser.fulfilled.match(res)) {
      toast.success("Account created!");
      navigate("/");
    } else {
      toast.error(res.payload || "Registration failed");
    }
  };

  return (
    <div className="mx-auto max-w-md animate-slideUp pt-6">
      <h1 className="mb-1 text-3xl font-extrabold text-gradient">Create account</h1>
      <p className="mb-4 text-sm text-muted">Join Sahulat as a customer or provider.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4 animate-scaleIn">
        <div>
          <label className="label">Full name</label>
          <input className="input" {...register("name", { required: true })} />
        </div>
        <div>
          <label className="label">Email</label>
          <input className="input" type="email" {...register("email", { required: true })} />
        </div>
        <div>
          <label className="label">Password (min 6 chars)</label>
          <input className="input" type="password" {...register("password", { required: true, minLength: 6 })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">City</label>
            <input className="input" {...register("city")} />
          </div>
          <div>
            <label className="label">Role</label>
            <select className="input" {...register("role")}>
              <option value="customer">Customer</option>
              <option value="provider">Provider</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        </div>

        {/* Admin signup requires the secret invite code (checked on the server). */}
        {role === "admin" && (
          <div>
            <label className="label">Admin invite code</label>
            <input className="input" {...register("adminInviteCode")} placeholder="Provided by your organizer" />
          </div>
        )}

        <button className="btn-primary w-full" disabled={status === "loading"}>
          {status === "loading" ? "Creating..." : "Sign up"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-muted">
        Already have an account? <Link to="/login" className="font-medium text-brand-blue">Login</Link>
      </p>
    </div>
  );
}
