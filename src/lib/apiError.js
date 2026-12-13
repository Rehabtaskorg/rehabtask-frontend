const GENERIC_MESSAGE = "Something went wrong. Please try again.";
const NETWORK_MESSAGE = "Can't reach the server. Check your connection and try again.";

const str = (v) => (typeof v === "string" && v.trim() ? v : null);

export const getApiErrorMessage = (error) => {
    if (error?.request && !error?.response) return NETWORK_MESSAGE;

    const { status, data } = error?.response ?? {};
    if (status >= 500) return GENERIC_MESSAGE;

    const firstFieldMessage = Array.isArray(data?.errors)
        ? data.errors.map((e) => str(e?.message)).find(Boolean)
        : null;

    return firstFieldMessage || str(data?.message) || GENERIC_MESSAGE;
};

export const getFieldErrors = (error) => {
    const errors = error?.response?.data?.errors;
    if (!Array.isArray(errors)) return {};

    return errors.reduce((acc, e) => {
        if (str(e?.field) && str(e?.message) && !Object.hasOwn(acc, e.field)) {
            acc[e.field] = e.message;
        }
        return acc;
    }, {});
};

export const isValidationError = (error) => {
    const res = error?.response;
    return (
        res?.data?.code === "VALIDATION_ERROR" ||
        (res?.status === 400 && Array.isArray(res?.data?.errors) && res.data.errors.length > 0)
    );
};
