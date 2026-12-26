import { lifecycleCopy } from './first-90-days-copy';

// Only day_2 may say that the Client came: it waits for her first class. The
// others go out by days since the plan started.
describe('lifecycleCopy', () => {
  it('keeps every milestone to one or two short sentences', () => {
    expect(lifecycleCopy).toEqual({
      day_2: {
        title: '¿Cómo te fue en tu primera clase?',
        message: 'Elige tu próxima clase cuando quieras.',
      },
      week_1: {
        title: 'Tu primera semana',
        message: '¿Dudas sobre los ejercicios? Cuéntale a tu instructora.',
      },
      day_30: {
        title: 'Tu primer mes',
        message:
          '¿Qué te gustaría trabajar ahora? Cuéntalo en tu próxima clase.',
      },
      day_90: {
        title: 'Tres meses con nosotras',
        message: 'Gracias por acompañarnos. ¡Nos alegra tenerte aquí!',
      },
    });
  });
});
