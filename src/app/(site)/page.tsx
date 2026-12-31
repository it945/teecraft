import { Film } from "@/components/home/film";
import { FilmShirts } from "@/components/home/film-shirts";
import { FirstScreen } from "@/components/home/first-screen";
import { DeliveryAndReturns, FiveShirts, PrintSection, Questions, SizeGuide } from "@/components/home/sections";
import { SayIt } from "@/components/home/say-it";

export default function HomePage() {
  return (
    <main id="page">
      <FirstScreen />
      <Film />
      <SayIt />
      <FiveShirts />
      <PrintSection />
      <FilmShirts />
      <SizeGuide />
      <DeliveryAndReturns />
      <Questions />
    </main>
  );
}
