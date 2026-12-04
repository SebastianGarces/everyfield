export const QA_STOP_MESSAGE =
	"Writes are stopped on this QA preview: STOP-P0 was raised (STOP-P0.md in the run folder). Do read-only checks only.";

export const isQaStopMessage = (message: string): boolean => message === QA_STOP_MESSAGE;
