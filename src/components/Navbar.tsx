import { BookOpen, Home, PlusCircle, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';

export type AppRoute = 'home' | 'categories' | 'quiz' | 'submit' | 'admin' | 'guide';

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  studentId: string;
  onOpenStudentModal: () => void;
}

export function Navbar({
  currentRoute,
  onNavigate,
  studentId,
  onOpenStudentModal,
}: NavbarProps) {
  const navItems: { id: AppRoute; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'categories', label: 'Categories' },
    { id: 'submit', label: 'Submit Question' },
    { id: 'admin', label: 'Admin' },
  ];

  const isActive = (id: AppRoute) => {
    if (id === 'categories' && currentRoute === 'quiz') return true;
    return currentRoute === id;
  };

  return (
    <>
      <header className="sticky top-0 z-30 w-full h-16 bg-[#070d1f]/90 backdrop-blur-xl border-b border-amber-400/20 shadow-[0_6px_30px_-12px_rgba(2,6,23,0.9)]">
        <div className="max-w-7xl mx-auto w-full h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Single-line GNOSIS Brand Logo + KNOW • THINK • WIN */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-3 whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-lg pr-1 group"
          >
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-300 via-amber-400 to-yellow-600 text-[#050a18] flex items-center justify-center shadow-[0_0_20px_rgba(250,204,21,0.4)] group-hover:scale-105 transition-transform duration-200 shrink-0">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="flex flex-col items-start leading-none">
              <span className="font-display text-lg sm:text-xl font-bold tracking-[0.16em] text-amber-300 group-hover:text-amber-200 transition-colors">
                GNOSIS
              </span>
              <span className="hidden sm:block text-[10px] font-semibold tracking-[0.2em] text-sky-300/85 uppercase mt-0.5">
                KNOW • THINK • WIN
              </span>
            </span>
          </button>

          {/* Zone 2: Clean single-line typography nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 lg:gap-8 text-sm font-medium text-slate-300"
          >
            {navItems.map((item) => {
              const active = isActive(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative py-2 whitespace-nowrap shrink-0 transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-md px-1 ${
                    active
                      ? 'text-amber-300 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 right-0 -bottom-[1px] h-0.5 rounded-full transition-all duration-200 ${
                      active
                        ? 'bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 opacity-100 shadow-[0_0_10px_rgba(250,204,21,0.7)]'
                        : 'bg-sky-400/50 opacity-0'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Sync Progress Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOpenStudentModal}
              className="min-h-[40px] px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-amber-200 bg-[#0d1736]/90 hover:bg-gradient-to-r hover:from-amber-300 hover:to-amber-400 hover:text-[#050a18] border border-amber-400/45 hover:border-amber-300 rounded-xl transition-all duration-200 whitespace-nowrap shrink-0 flex items-center gap-2 cursor-pointer shadow-[0_0_20px_-6px_rgba(250,204,21,0.35)] hover:shadow-[0_0_24px_-4px_rgba(250,204,21,0.65)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <UserCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate max-w-[125px]">
                {studentId ? `ID: ${studentId}` : 'Sync Progress'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 pb-safe bg-[#070d1f]/95 backdrop-blur-xl border-t border-amber-400/20 grid grid-cols-4 items-center"
      >
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className={`h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium whitespace-nowrap cursor-pointer ${
            currentRoute === 'home' ? 'text-amber-300 font-semibold' : 'text-slate-400'
          }`}
        >
          <Home className="w-5 h-5" aria-hidden="true" />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('categories')}
          className={`h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium whitespace-nowrap cursor-pointer ${
            currentRoute === 'categories' || currentRoute === 'quiz'
              ? 'text-amber-300 font-semibold'
              : 'text-slate-400'
          }`}
        >
          <BookOpen className="w-5 h-5" aria-hidden="true" />
          <span>Categories</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('submit')}
          className={`h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium whitespace-nowrap cursor-pointer ${
            currentRoute === 'submit' ? 'text-amber-300 font-semibold' : 'text-slate-400'
          }`}
        >
          <PlusCircle className="w-5 h-5" aria-hidden="true" />
          <span>Submit</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('admin')}
          className={`h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium whitespace-nowrap cursor-pointer ${
            currentRoute === 'admin' ? 'text-amber-300 font-semibold' : 'text-slate-400'
          }`}
        >
          <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          <span>Admin</span>
        </button>
      </nav>
    </>
  );
}
