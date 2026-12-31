import { FilmAndShirt } from "@/components/home/film-and-shirt";
import { FilmShirts } from "@/components/home/film-shirts";
import { FiveShirts, PrintSection, Questions, SizesAndDelivery } from "@/components/home/sections";
import { SayIt } from "@/components/home/say-it";

export default function HomePage() {
  return (
    <main id="page">
      <FilmAndShirt />
      <PrintSection />
      <SayIt />
      <FilmShirts />
      <FiveShirts />
      <SizesAndDelivery />
      <Questions />
    </main>
  );
}
