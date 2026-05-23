import "./admin-hud.css";

export const metadata = {
  title: "GAMEVAULT LK // ADMIN CONSOLE",
  description: "Secure, high-speed telemetry console for GameVault LK catalog operations",
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-hud-body min-h-screen bg-[#060814]">
      {children}
    </div>
  );
}
