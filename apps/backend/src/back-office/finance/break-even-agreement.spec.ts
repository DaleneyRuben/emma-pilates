import { breakEven } from '../../../../../packages/studio-economics/src/break-even';
import { breakEvenCentavos } from './monthly-result';

// The Simulador works in the browser with the shared package; Inicio, Finanzas
// and Informes read the server. The same costs have to give the same number.
describe('the break-even of the server and of the Simulador', () => {
  it.each([
    [2_117_500, 929_500, 16],
    [2_117_500, 944_500, 16],
    [2_117_500, 570_500, 16.5],
    [1_234_567, 90, 13],
    [0, 929_500, 0],
  ])(
    'agree for %i fixed and %i variable at %d %%',
    (fixedCostsCentavos, variableCostsCentavos, taxRatePercent) => {
      expect(
        breakEven({ fixedCostsCentavos, variableCostsCentavos, taxRatePercent })
          .breakEvenCentavos,
      ).toBe(
        breakEvenCentavos({
          costsCentavos: fixedCostsCentavos + variableCostsCentavos,
          taxRatePercent,
        }),
      );
    },
  );
});
