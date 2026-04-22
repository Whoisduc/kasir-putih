import { useState } from "react";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { useAuth } from "../context/AuthContext";

export default function DashboardLayout({ children }) {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();

  return (
    <div className="layout">
      <Sidebar open={open} setOpen={setOpen} />

      <div className="main">
        <Topbar setOpen={setOpen} user={user} />

        <div className="content">{children}</div>
      </div>
    </div>
  );
}