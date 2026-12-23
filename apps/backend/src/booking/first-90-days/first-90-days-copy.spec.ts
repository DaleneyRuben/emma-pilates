import { lifecycleCopy } from './first-90-days-copy';

// They go out by days since the plan started, so none may say or assume that
// the Client already came to a class.
describe('lifecycleCopy', () => {
  it('keeps every milestone to one or two short sentences', () => {
    expect(lifecycleCopy).toEqual({
      day_2: {
        title: 'Tus primeras clases',
        message:
          'Reserva cuando quieras y elige el horario que te quede mejor.',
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
