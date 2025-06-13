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
    <header className="bg-white border-b border-gray-100 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-2">
            <BookOpen className="h-8 w-8 text-accent" />
            <h1 className="text-2xl font-playfair font-bold text-primary">
              Literary Lens
            </h1>
          </div>
          
          <nav className="hidden md:flex space-x-8">
            <button
              onClick={() => scrollToSection("analyze")}
              className="text-secondary hover:text-primary transition-colors font-medium"
            >
              Analyze
            </button>
            <button
              onClick={() => scrollToSection("features")}
              className="text-secondary hover:text-primary transition-colors font-medium"
            >
              Features
            </button>
            <button
              onClick={() => scrollToSection("about")}
              className="text-secondary hover:text-primary transition-colors font-medium"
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
