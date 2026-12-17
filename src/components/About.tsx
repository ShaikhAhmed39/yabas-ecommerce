import { Section } from '@/components/ornaments';

export function About() {
  return (
    <section id="about" className="jaali-teal mt-8 py-14 text-cream-100 sm:py-20">
      <Section className="max-w-3xl text-center">
        <p className="font-deva text-gold-200">हमारी कहानी</p>
        <h2 className="mt-1 font-display text-2xl leading-tight tracking-wide text-gold-100 sm:text-4xl">Born in Mumbai&apos;s jewellery lanes, made for every occasion</h2>
        <p className="mx-auto mt-5 max-w-xl text-base leading-8 text-cream-200/90">
          Yaba&apos;s Imitation &amp; Jewellery brings the look of gold-plated craftsmanship at honest prices. We believe every woman deserves to shine, whatever her budget.
        </p>
      </Section>
    </section>
  );
}
