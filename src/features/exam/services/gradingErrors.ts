/** The question bank could not be read, so some submitted IDs cannot be graded yet. */
export class GradingSourceUnavailableError extends Error {
  constructor(cause?: unknown) {
    super('No se pudo leer el banco de preguntas para calificar', { cause });
    this.name = 'GradingSourceUnavailableError';
  }
}
