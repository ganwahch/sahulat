import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import api, { errMsg } from "../lib/api";

// Customer books a chosen service: pick area/address, optionally a verified
// provider, and an optional schedule date.
export default function NewBooking() {
  const { serviceId } = useParams();
  const navigate = useNavigate();
  const { register, handleSubmit } = useForm();
  const [service, setService] = useState(null);
  const [providers, setProviders] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        // Find the service from the catalogue + load verified providers.
        const [{ data: svcData }, { data: provData }] = await Promise.all([
          api.get("/services"),
          api.get("/providers"),
        ]);
        setService(svcData.services.find((s) => s._id === serviceId));
        setProviders(provData.providers);
      } catch (err) {
        toast.error(errMsg(err));
      }
    })();
  }, [serviceId]);

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      const body = {
        serviceId,
        area: values.area,
        address: values.address,
        scheduledFor: values.scheduledFor || undefined,
        providerId: values.providerId || undefined,
      };
      const { data } = await api.post("/bookings", body);
      toast.success(`Booking ${data.booking.trackingNumber} created!`);
      navigate(`/bookings/${data.booking._id}`);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (!service) return <p className="text-muted">Loading service...</p>;

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="mb-1 text-2xl font-bold">Book: {service.title}</h1>
      <p className="mb-4 text-sm text-muted">
        {service.category} · <span className="font-semibold text-brand-green">PKR {service.basePrice}</span>
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4">
        <div>
          <label className="label">Area / City *</label>
          <input className="input" placeholder="e.g. Clifton, Karachi" {...register("area", { required: true })} />
        </div>
        <div>
          <label className="label">Address</label>
          <input className="input" placeholder="House / street details" {...register("address")} />
        </div>
        <div>
          <label className="label">Preferred date/time</label>
          <input className="input" type="datetime-local" {...register("scheduledFor")} />
        </div>
        <div>
          <label className="label">Choose a verified provider (optional)</label>
          <select className="input" {...register("providerId")}>
            <option value="">Any available provider</option>
            {providers.map((p) => (
              <option key={p._id} value={p.user?._id}>
                {p.businessName || p.user?.name} ✓ {p.ratingAvg ? `(${p.ratingAvg}★)` : ""}
              </option>
            ))}
          </select>
        </div>
        <button className="btn-primary w-full" disabled={submitting}>
          {submitting ? "Creating..." : "Confirm booking"}
        </button>
      </form>
    </div>
  );
}
