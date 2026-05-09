import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { CheckCircle, Layers, Bell, Users } from "lucide-react";
import Lanyard from "@/components/Lanyard/Lanyard";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-indigo-900 to-violet-900 text-white flex flex-col">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-5 max-w-6xl mx-auto w-full">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-lg bg-white flex items-center justify-center">
            <span className="text-indigo-700 font-black text-sm tracking-tight">CIE</span>
          </div>
          <div className="hidden sm:block">
            <div className="text-white font-bold text-sm leading-tight">CIE</div>
            <div className="text-white/50 text-xs leading-tight">Innovation Council</div>
          </div>
        </div>
        <div className="flex gap-3">
          <Link href="/sign-in">
            <Button variant="ghost" className="text-white/80 hover:text-white hover:bg-white/10">Sign in</Button>
          </Link>
          <Link href="/sign-up">
            <Button className="bg-white text-indigo-900 hover:bg-white/90 font-semibold">Get started</Button>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <div className="flex-1 flex flex-col lg:flex-row items-center justify-center gap-8 px-6 py-12 max-w-6xl mx-auto w-full">
        {/* Left: text content */}
        <div className="flex flex-col items-center lg:items-start text-center lg:text-left flex-1">
          <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-1.5 text-sm text-white/80 mb-8">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Centre for Innovation and Entrepreneurship
          </div>
          <h1 className="text-5xl md:text-6xl font-extrabold mb-6 leading-tight">
            Your council's<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 to-violet-300">command center</span>
          </h1>
          <p className="text-xl text-white/70 mb-10 max-w-2xl">
            Manage tasks, coordinate departments, and keep your innovation council aligned — all in one focused workspace.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <Link href="/sign-up">
              <Button size="lg" className="bg-white text-indigo-900 hover:bg-white/90 font-bold text-base px-8">
                Join your workspace
              </Button>
            </Link>
            <Link href="/sign-in">
              <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10 text-base px-8">
                Sign in
              </Button>
            </Link>
          </div>
        </div>

        {/* Right: Lanyard 3D component */}
        <div className="w-full lg:w-[480px] h-[480px] flex-shrink-0 overflow-hidden rounded-xl">
          <Lanyard position={[0, 0, 24]} gravity={[0, -40, 0]} fov={20} transparent={true} />
        </div>
      </div>

      {/* Features */}
      <div className="max-w-5xl mx-auto w-full px-6 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: CheckCircle, title: "Task Management", desc: "Assign, track, and approve tasks across departments" },
            { icon: Layers, title: "Verticals", desc: "Organize work across Microprojects, Studio, Cohort, and more" },
            { icon: Bell, title: "Notifications", desc: "Real-time updates on task assignments and approvals" },
            { icon: Users, title: "Role-Based Access", desc: "Admin, Lead, and Member roles with appropriate permissions" },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="bg-white/5 border border-white/10 rounded-xl p-5 backdrop-blur-sm">
              <div className="w-9 h-9 rounded-lg bg-indigo-500/30 flex items-center justify-center mb-3">
                <Icon size={18} className="text-indigo-300" />
              </div>
              <h3 className="font-semibold mb-1">{title}</h3>
              <p className="text-sm text-white/60">{desc}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="text-center py-6 text-white/30 text-sm border-t border-white/10">
        CIE Workspace &copy; {new Date().getFullYear()}
      </div>
    </div>
  );
}
