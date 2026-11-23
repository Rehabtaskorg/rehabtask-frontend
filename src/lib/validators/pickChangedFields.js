const normalize = (val) => (val === "" || val === undefined ? null : val);

const isSameSet = (a, b) =>
    a.length === b.length &&
    [...a].sort().every((value, i) => value === [...b].sort()[i]);

const isUnchanged = (next, previous) => {
    if (Array.isArray(next) || Array.isArray(previous)) {
        return isSameSet(next ?? [], previous ?? []);
    }
    return normalize(next) === normalize(previous);
};

export const pickChangedFields = (formValues, loadedProfile, fieldNames) => {
    return fieldNames.reduce((changed, field) => {
        if (!isUnchanged(formValues?.[field], loadedProfile?.[field])) {
            changed[field] = Array.isArray(formValues[field])
                ? formValues[field]
                : normalize(formValues[field]);
        }
        return changed;
    }, {});
};
