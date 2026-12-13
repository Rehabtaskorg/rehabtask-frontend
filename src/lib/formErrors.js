export const FIX_HIGHLIGHTED_FIELDS_MESSAGE =
    "Please fix the highlighted fields before continuing.";

export const makeOnInvalid = (setError) => () =>
    setError(FIX_HIGHLIGHTED_FIELDS_MESSAGE);
