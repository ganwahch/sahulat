// A coloured pill showing a booking status (or verification status).
const COLORS = {
  Requested: "surface-sunken text-strong",
  Accepted: "bg-blue-100 text-blue-700",
  "On the way": "bg-indigo-100 text-indigo-700",
  "In Progress": "bg-amber-100 text-amber-700",
  Completed: "bg-green-100 text-green-700",
  Cancelled: "bg-red-100 text-red-700",
  pending: "bg-amber-100 text-amber-700",
  verified: "bg-green-100 text-green-700",
  rejected: "bg-red-100 text-red-700",
  paid: "bg-green-100 text-green-700",
  unpaid: "surface-sunken text-muted",
};

export default function StatusBadge({ status }) {
  const cls = COLORS[status] || "surface-sunken text-strong";
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      {status}
    </span>
  );
}
