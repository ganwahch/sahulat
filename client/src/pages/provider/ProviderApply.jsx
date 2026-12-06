import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import api, { errMsg } from "../../lib/api";
import StatusBadge from "../../components/StatusBadge";

// Provider verification page: submit business info + upload documents (Multer),
// and see the current verification status / rejection reason.
export default function ProviderApply() {
  const { register, handleSubmit } = useForm();
  const [profile, setProfile] = useState(null);
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const { data } = await api.get("/providers/me");
      setProfile(data.profile);
    } catch {
      setProfile(null); // no application yet
    }
  };
  useEffect(() => { load(); }, []);

  const onSubmit = async (values) => {
    setBusy(true);
    try {
      // multipart/form-data because we upload files along with text fields.
      const fd = new FormData();
      fd.append("businessName", values.businessName || "");
      fd.append("bio", values.bio || "");
      fd.append("serviceAreas", values.serviceAreas || "");
      fd.append("categories", values.categories || "");
      files.forEach((f) => fd.append("documents", f));
      await api.post("/providers/apply", fd, { headers: { "Content-Type": "multipart/form-data" } });
      toast.success("Application submitted for review");
      setFiles([]);
      load();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg space-y-5">
      <h1 className="text-2xl font-bold">Provider verification</h1>

      {profile && (
        <div className="card">
          <div className="flex items-center justify-between">
            <span className="font-medium">Current status</span>
            <StatusBadge status={profile.verificationStatus} />
          </div>
          {profile.verificationStatus === "rejected" && profile.rejectionReason && (
            <p className="mt-2 text-sm text-red-600">Reason: {profile.rejectionReason}</p>
          )}
          {profile.verificationStatus === "verified" && (
            <p className="mt-2 text-sm text-green-600">✓ You are verified. Customers can now book you.</p>
          )}
          {profile.documents?.length > 0 && (
            <div className="mt-3 text-sm">
              <p className="text-muted">Submitted documents:</p>
              <ul className="list-inside list-disc">
                {profile.documents.map((d, i) => (
                  <li key={i}>
                    <a className="text-brand-blue" href={`${import.meta.env.VITE_API_URL?.replace("/api", "") || "http://localhost:5000"}${d.url}`} target="_blank" rel="noreferrer">{d.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4">
        <h2 className="font-semibold">{profile ? "Update application" : "Apply to become a provider"}</h2>
        <div>
          <label className="label">Business name</label>
          <input className="input" defaultValue={profile?.businessName} {...register("businessName")} />
        </div>
        <div>
          <label className="label">Bio</label>
          <textarea className="input" rows={2} defaultValue={profile?.bio} {...register("bio")} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Service areas (comma-separated)</label>
            <input className="input" placeholder="Karachi, DHA" {...register("serviceAreas")} />
          </div>
          <div>
            <label className="label">Categories (comma-separated)</label>
            <input className="input" placeholder="home, health" {...register("categories")} />
          </div>
        </div>
        <div>
          <label className="label">Verification documents (JPG/PNG/PDF, max 5)</label>
          <input
            className="input"
            type="file"
            multiple
            accept=".jpg,.jpeg,.png,.pdf"
            onChange={(e) => setFiles(Array.from(e.target.files).slice(0, 5))}
          />
        </div>
        <button className="btn-primary w-full" disabled={busy}>
          {busy ? "Submitting..." : "Submit for review"}
        </button>
      </form>
    </div>
  );
}
