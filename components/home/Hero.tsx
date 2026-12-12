import Link from "next/link";
import { Button } from "@/components/ui/button";
import HeroLogo3D from "./HeroLogo3D";

export default function Hero() {
  return (
    <section className="relative min-h-screen flex items-center py-24">
      <div className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-12 px-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">

        <div>
          {/* Title */}
          <h1 className="text-balance text-4xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Custom software and web development
          </h1>

          {/* Description */}
          <p className="mt-6 max-w-2xl text-pretty text-lg leading-relaxed text-muted-foreground">
            Fitzsystems builds reliable, maintainable web applications designed to scale with your business.
          </p>

          {/* Call To Actions */}
          <div className="mt-10 flex items-center gap-4">
            <Button size="lg" asChild>
              <Link href="/projects">View Projects</Link>
            </Button>
            <Button size="lg" asChild variant="outline">
              <Link href="/contact">Start a Project</Link>
            </Button>
          </div>
        </div>

        {/* Logo Mark */}
        <div className="mx-auto w-full max-w-64 sm:max-w-80 lg:max-w-[460px]">
          <HeroLogo3D/>
        </div>
      </div>
    </section>
  );
}
