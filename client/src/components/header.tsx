import { BookOpen, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

export default function Header() {
  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <header className="glass-morphism border-b border-white/20 fixed top-0 left-0 right-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-2">
            <BookOpen className="h-8 w-8 text-white" />
            <h1 className="text-2xl font-bold text-white">
              Literary Lens
              <span className="text-sm font-normal ml-2 px-2 py-1 bg-blue-500/30 rounded-full border border-blue-400/50">v2</span>
            </h1>
          </div>
          
          <nav className="hidden md:flex space-x-8">
            <button
              onClick={() => scrollToSection("analyze")}
              className="text-white/80 hover:text-white transition-colors font-medium"
            >
              Analyze
            </button>
            <button
              onClick={() => scrollToSection("features")}
              className="text-white/80 hover:text-white transition-colors font-medium"
            >
              Features
            </button>
            <button
              onClick={() => scrollToSection("about")}
              className="text-white/80 hover:text-white transition-colors font-medium"
            >
              About
            </button>
          </nav>

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden">
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent>
              <div className="flex flex-col space-y-4 mt-8">
                <button
                  onClick={() => scrollToSection("analyze")}
                  className="text-left text-secondary hover:text-primary transition-colors font-medium"
                >
                  Analyze
                </button>
                <button
                  onClick={() => scrollToSection("features")}
                  className="text-left text-secondary hover:text-primary transition-colors font-medium"
                >
                  Features
                </button>
                <button
                  onClick={() => scrollToSection("about")}
                  className="text-left text-secondary hover:text-primary transition-colors font-medium"
                >
                  About
                </button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
