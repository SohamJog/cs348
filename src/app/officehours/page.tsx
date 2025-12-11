"use client";

import { useMemo, useState } from "react";
import { api } from "~/trpc/react";

type FormState = {
  id?: string;
  start: string; // <input type="datetime-local">
  end: string; // <input type="datetime-local">
  courseId: string;
  roomId: string;
  notes?: string;
};

export default function Page() {
  const utils = api.useContext();

  // Lookups + rows
  const { data: courses } = api.officeHour.getCourses.useQuery();
  const { data: rooms } = api.officeHour.getRooms.useQuery();
  const { data: rows } = api.officeHour.list.useQuery();

  // Report state
  const [filters, setFilters] = useState<{
    from?: string;
    to?: string;
    courseId?: string;
    roomId?: string;
  }>({});
  const reportInput = useMemo(
    () => ({
      from: filters.from ? new Date(filters.from) : undefined,
      to: filters.to ? new Date(filters.to) : undefined,
      courseId: filters.courseId || undefined,
      roomId: filters.roomId || undefined,
    }),
    [filters],
  );
  const reportQuery = api.officeHour.report.useQuery(reportInput, {
    // v5 replacement for keepPreviousData
    placeholderData: (prev) => prev, // shows last result while refetching
    refetchOnWindowFocus: false, // optional, keeps UI calm
  });
  // Form state
  const [form, setForm] = useState<FormState>({
    start: "",
    end: "",
    courseId: "",
    roomId: "",
    notes: "",
  });
  const isEditing = !!form.id;

  // Mutations
  const createMut = api.officeHour.create.useMutation({
    onSuccess: async () => {
      await utils.officeHour.list.invalidate();
      resetForm();
      setFlash({ type: "success", msg: "Created office hour." });
    },
    onError: (e) => setFlash({ type: "error", msg: e.message }),
  });
  const updateMut = api.officeHour.update.useMutation({
    onSuccess: async () => {
      await utils.officeHour.list.invalidate();
      resetForm();
      setFlash({ type: "success", msg: "Updated office hour." });
    },
    onError: (e) => setFlash({ type: "error", msg: e.message }),
  });
  const deleteMut = api.officeHour.remove.useMutation({
    onSuccess: async () => {
      await utils.officeHour.list.invalidate();
      setFlash({ type: "info", msg: "Deleted office hour." });
    },
    onError: (e) => setFlash({ type: "error", msg: e.message }),
  });

  // Simple flash banner
  const [flash, setFlash] = useState<{
    type: "success" | "error" | "info";
    msg: string;
  } | null>(null);

  function toDate(val: string) {
    return val ? new Date(val) : null;
  }
  function toLocalInput(d: Date) {
    const pad = (n: number) => n.toString().padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  function resetForm() {
    setForm({ start: "", end: "", courseId: "", roomId: "", notes: "" });
  }

  return (
    <div
      style={{
        maxWidth: 1000,
        margin: "0 auto",
        padding: "24px",
        fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Arial",
      }}
    >
      <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 16 }}>
        Office Hours — Admin & Report
      </h1>

      {flash && (
        <div
          style={{
            padding: "10px 12px",
            borderRadius: 6,
            marginBottom: 12,
            border: "1px solid",
            background:
              flash.type === "error"
                ? "#ffecec"
                : flash.type === "success"
                  ? "#ecfff3"
                  : "#eef5ff",
            borderColor:
              flash.type === "error"
                ? "#ffb3b3"
                : flash.type === "success"
                  ? "#b2f0c4"
                  : "#b5cffc",
            color: "#1a1a1a",
          }}
        >
          {flash.msg}
        </div>
      )}

      {/* Tabs (barebones) */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <a href="#manage" style={tabLinkStyle}>
          Manage
        </a>
        <a href="#report" style={tabLinkStyle}>
          Report
        </a>
      </div>

      {/* Manage */}
      <section id="manage" style={cardStyle}>
        <h2 style={h2Style}>Create / Edit</h2>
        <div style={grid2}>
          <div style={fieldStyle}>
            <label style={labelStyle}>Start *</label>
            <input
              type="datetime-local"
              value={form.start}
              onChange={(e) =>
                setForm((f) => ({ ...f, start: e.target.value }))
              }
              style={inputStyle}
            />
          </div>
          <div style={fieldStyle}>
            <label style={labelStyle}>End *</label>
            <input
              type="datetime-local"
              value={form.end}
              onChange={(e) => setForm((f) => ({ ...f, end: e.target.value }))}
              style={inputStyle}
            />
          </div>
          <div style={fieldStyle}>
            <label style={labelStyle}>Course *</label>
            <select
              value={form.courseId}
              onChange={(e) =>
                setForm((f) => ({ ...f, courseId: e.target.value }))
              }
              style={inputStyle}
            >
              <option value="">Select course</option>
              {courses?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div style={fieldStyle}>
            <label style={labelStyle}>Room *</label>
            <select
              value={form.roomId}
              onChange={(e) =>
                setForm((f) => ({ ...f, roomId: e.target.value }))
              }
              style={inputStyle}
            >
              <option value="">Select room</option>
              {rooms?.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          <div style={{ gridColumn: "1 / -1", ...fieldStyle }}>
            <label style={labelStyle}>Notes</label>
            <textarea
              value={form.notes ?? ""}
              onChange={(e) =>
                setForm((f) => ({ ...f, notes: e.target.value }))
              }
              rows={3}
              style={{ ...inputStyle, resize: "vertical" }}
            />
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          <button
            onClick={() => {
              const start = toDate(form.start);
              const end = toDate(form.end);
              if (!start || !end || !form.courseId || !form.roomId) {
                setFlash({
                  type: "error",
                  msg: "Please fill all required fields.",
                });
                return;
              }
              const payload = {
                start,
                end,
                courseId: form.courseId,
                roomId: form.roomId,
                notes: form.notes,
              };
              if (isEditing) {
                updateMut.mutate({ id: form.id!, ...payload });
              } else {
                createMut.mutate(payload);
              }
            }}
            style={primaryBtn}
          >
            {isEditing ? "Update" : "Create"}
          </button>
          {isEditing && (
            <button onClick={resetForm} style={ghostBtn}>
              Cancel
            </button>
          )}
        </div>
      </section>

      {/* Existing */}
      <h2 style={{ ...h2Style, marginTop: 24 }}>Existing Office Hours</h2>
      <div
        style={{
          overflowX: "auto",
          border: "1px solid #e5e7eb",
          borderRadius: 8,
        }}
      >
        <table style={tableStyle}>
          <thead>
            <tr>
              <th style={thStyle}>Start</th>
              <th style={thStyle}>End</th>
              <th style={thStyle}>Course</th>
              <th style={thStyle}>Room</th>
              <th style={thStyle}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows?.map((row) => (
              <tr key={row.id}>
                <td style={tdStyle}>{new Date(row.start).toLocaleString()}</td>
                <td style={tdStyle}>{new Date(row.end).toLocaleString()}</td>
                <td style={tdStyle}>{row.course.name}</td>
                <td style={tdStyle}>{row.room.name}</td>
                <td style={tdStyle}>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      onClick={() => {
                        setForm({
                          id: row.id,
                          start: toLocalInput(new Date(row.start)),
                          end: toLocalInput(new Date(row.end)),
                          courseId: row.courseId,
                          roomId: row.roomId,
                          notes: row.notes ?? "",
                        });
                        window.location.hash = "#manage";
                      }}
                      style={smallBtn}
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => deleteMut.mutate({ id: row.id })}
                      style={dangerBtn}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!rows?.length && (
              <tr>
                <td style={tdStyle} colSpan={5}>
                  No office hours yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Report */}
      <section id="report" style={{ ...cardStyle, marginTop: 32 }}>
        <h2 style={h2Style}>Report</h2>
        <div style={grid2}>
          <div style={fieldStyle}>
            <label style={labelStyle}>From (date)</label>
            <input
              type="date"
              value={filters.from ?? ""}
              onChange={(e) =>
                setFilters((f) => ({ ...f, from: e.target.value || undefined }))
              }
              style={inputStyle}
            />
          </div>
          <div style={fieldStyle}>
            <label style={labelStyle}>To (date)</label>
            <input
              type="date"
              value={filters.to ?? ""}
              onChange={(e) =>
                setFilters((f) => ({ ...f, to: e.target.value || undefined }))
              }
              style={inputStyle}
            />
          </div>
          <div style={fieldStyle}>
            <label style={labelStyle}>Course</label>
            <select
              value={filters.courseId ?? ""}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  courseId: e.target.value || undefined,
                }))
              }
              style={inputStyle}
            >
              <option value="">All</option>
              {courses?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div style={fieldStyle}>
            <label style={labelStyle}>Room</label>
            <select
              value={filters.roomId ?? ""}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  roomId: e.target.value || undefined,
                }))
              }
              style={inputStyle}
            >
              <option value="">All</option>
              {rooms?.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <button
          onClick={() => reportQuery.refetch()}
          style={{ ...primaryBtn, marginTop: 8 }}
        >
          Generate
        </button>

        {/* Stats */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 12,
            marginTop: 16,
          }}
        >
          <div style={tileStyle}>
            <div style={tileLabel}>Total Sessions</div>
            <div style={tileValue}>
              {reportQuery.data?.stats.totalSessions ?? 0}
            </div>
          </div>
          <div style={tileStyle}>
            <div style={tileLabel}>Avg Duration (hrs)</div>
            <div style={tileValue}>
              {reportQuery.data?.stats.avgDurationHours ?? 0}
            </div>
          </div>
        </div>

        <div
          style={{
            overflowX: "auto",
            border: "1px solid #e5e7eb",
            borderRadius: 8,
            marginTop: 12,
          }}
        >
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>Start</th>
                <th style={thStyle}>End</th>
                <th style={thStyle}>Course</th>
                <th style={thStyle}>Room</th>
                <th style={thStyle}>Notes</th>
              </tr>
            </thead>
            <tbody>
              {reportQuery.data?.rows.map((r) => (
                <tr key={r.id}>
                  <td style={tdStyle}>{new Date(r.start).toLocaleString()}</td>
                  <td style={tdStyle}>{new Date(r.end).toLocaleString()}</td>
                  <td style={tdStyle}>{r.course.name}</td>
                  <td style={tdStyle}>{r.room.name}</td>
                  <td style={tdStyle}>{r.notes ?? ""}</td>
                </tr>
              ))}
              {!reportQuery.data?.rows.length && (
                <tr>
                  <td style={tdStyle} colSpan={5}>
                    No results for current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <p style={{ color: "#6b7280", fontSize: 12, marginTop: 24 }}>
        * Dropdowns are built dynamically from the database (Courses, Rooms).
      </p>
    </div>
  );
}

/* ---------- tiny styles ---------- */

const cardStyle: React.CSSProperties = {
  border: "1px solid #e5e7eb",
  borderRadius: 8,
  padding: 16,
  background: "#fff",
};

const h2Style: React.CSSProperties = {
  fontSize: 20,
  fontWeight: 700,
  marginBottom: 12,
};

const grid2: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
  gap: 12,
};

const fieldStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 6,
};

const labelStyle: React.CSSProperties = { fontSize: 13, color: "#374151" };

const inputStyle: React.CSSProperties = {
  padding: "8px 10px",
  borderRadius: 6,
  border: "1px solid #d1d5db",
  background: "#fff",
};

const primaryBtn: React.CSSProperties = {
  padding: "8px 12px",
  background: "#2563eb",
  color: "#fff",
  border: "1px solid #1d4ed8",
  borderRadius: 6,
  cursor: "pointer",
};

const ghostBtn: React.CSSProperties = {
  padding: "8px 12px",
  background: "transparent",
  border: "1px solid #d1d5db",
  borderRadius: 6,
  cursor: "pointer",
};

const smallBtn: React.CSSProperties = {
  padding: "6px 10px",
  background: "#f3f4f6",
  border: "1px solid #d1d5db",
  borderRadius: 6,
  cursor: "pointer",
};

const dangerBtn: React.CSSProperties = {
  padding: "6px 10px",
  background: "#fee2e2",
  border: "1px solid #fca5a5",
  color: "#991b1b",
  borderRadius: 6,
  cursor: "pointer",
};

const tableStyle: React.CSSProperties = {
  width: "100%",
  borderCollapse: "separate",
  borderSpacing: 0,
  fontSize: 14,
};

const thStyle: React.CSSProperties = {
  textAlign: "left",
  padding: "10px 12px",
  background: "#f9fafb",
  borderBottom: "1px solid #e5e7eb",
  position: "sticky",
  top: 0,
};

const tdStyle: React.CSSProperties = {
  padding: "10px 12px",
  borderTop: "1px solid #e5e7eb",
};

const tabLinkStyle: React.CSSProperties = {
  padding: "8px 12px",
  border: "1px solid #d1d5db",
  borderRadius: 6,
  textDecoration: "none",
  color: "#111827",
  background: "#f9fafb",
};

const tileStyle: React.CSSProperties = {
  border: "1px solid #e5e7eb",
  borderRadius: 8,
  padding: 12,
  background: "#fff",
};

const tileLabel: React.CSSProperties = { fontSize: 12, color: "#6b7280" };
const tileValue: React.CSSProperties = { fontSize: 22, fontWeight: 700 };
