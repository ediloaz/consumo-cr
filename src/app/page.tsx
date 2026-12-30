import { CalculatorApp } from "@/components/calculator-app/calculator-app";
import { configForAppliance } from "@/components/calculator/state";
import { DEFAULT_APPLIANCE_SLUG } from "@/data/appliances";

export default function Home() {
  return (
    <div className="mx-auto w-full max-w-page px-4 pt-6 pb-12 sm:px-6 sm:pt-10 lg:pb-20">
      <div className="mb-6 max-w-2xl sm:mb-8">
        <p className="text-sm font-semibold text-primary">
          Calculadora de consumo eléctrico · Costa Rica
        </p>
        <h1 className="mt-1.5 text-3xl leading-tight font-semibold text-ink sm:text-4xl">
          ¿Cuánto te cuesta la electricidad de cada equipo?
        </h1>
        <p className="mt-2 text-base text-ink-muted">
          Elegí un electrodoméstico, ajustá cómo lo usás y mirá el costo en
          colones al instante. Después descubrí cuánto podés ahorrar.
        </p>
      </div>
      <CalculatorApp
        initialConfig={configForAppliance(DEFAULT_APPLIANCE_SLUG)}
      />
    </div>
  );
}
