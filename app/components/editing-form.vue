<template>
    <section class="card shadow-sm h-100" aria-label="Matrix transformations">
        <div class="card-body">
            <h2 class="h4 card-title">Transformations</h2>
            <div class="mb-4">
                <h3 class="h6 text-uppercase text-body-secondary">Current matrix</h3>
                <pre class="bg-body-secondary bg-opacity-10 border rounded p-3 mb-0 font-monospace small">{{
                    formatCurrentMatrix()
                }}</pre>
            </div>
            <div>
                <h3 class="h6 text-uppercase text-body-secondary">Next operation</h3>
                <ul class="list-group list-group-flush mb-3">
                    <li class="list-group-item px-0">
                        <div class="d-flex flex-wrap align-items-center gap-2">
                            <label class="d-flex align-items-center gap-2 mb-0">
                                <input
                                    v-model="selectedOperationType"
                                    class="form-check-input mt-0 flex-shrink-0"
                                    type="radio"
                                    name="selected-operation-type"
                                    value="multiply"
                                />
                                Multiply
                            </label>
                            <span class="d-flex flex-wrap align-items-center gap-2">
                                <RowSelector
                                    v-model:selected-row="multiplyOperationRowId"
                                    :matrix-row-length="matrixRowLength"
                                />
                                by
                                <input
                                    v-model.number="multiplyOperationValue"
                                    class="form-control form-control-sm matrix-number-input"
                                    type="number"
                                />
                            </span>
                        </div>
                    </li>
                    <li class="list-group-item px-0">
                        <div class="d-flex flex-wrap align-items-center gap-2">
                            <label class="d-flex align-items-center gap-2 mb-0">
                                <input
                                    v-model="selectedOperationType"
                                    class="form-check-input mt-0 flex-shrink-0"
                                    type="radio"
                                    name="selected-operation-type"
                                    value="add"
                                />
                                Add
                            </label>
                            <span class="d-flex flex-wrap align-items-center gap-2">
                                <input
                                    v-model.number="addOperationValue01"
                                    class="form-control form-control-sm matrix-number-input"
                                    type="number"
                                />
                                ×
                                <RowSelector
                                    v-model:selected-row="addOperationRowId01"
                                    :matrix-row-length="matrixRowLength"
                                />
                                to
                                <input
                                    v-model.number="addOperationValue02"
                                    class="form-control form-control-sm matrix-number-input"
                                    type="number"
                                />
                                ×
                                <RowSelector
                                    v-model:selected-row="addOperationRowId02"
                                    :matrix-row-length="matrixRowLength"
                                    :valid="!hasDuplicateAddSourceRows"
                                />
                                and replace
                                <RowSelector
                                    v-model:selected-row="addOperationRowToReplace"
                                    :matrix-row-length="matrixRowLength"
                                    :valid="!hasInvalidAddReplaceRow"
                                />
                            </span>
                        </div>
                    </li>
                </ul>
                <button type="button" class="btn btn-primary" :disabled="isApplyDisabled" @click="applyTransformation">
                    Apply transformation
                </button>
            </div>
        </div>
    </section>
</template>

<script setup lang="ts">
    import type { MatrixTransformation, MatrixTransformationStep } from '../types/matrix-transformation';
    import { applyMatrixTransformation } from '../utils/apply-matrix-transformation';
    import { formatMatrix } from '../utils/format-matrix';

    type OperationType = 'multiply' | 'add';

    const emit = defineEmits<{
        'transformation-applied': [steps: MatrixTransformationStep[]];
    }>();

    const matrix = defineModel<Map<number, number[]>>('matrix', {
        required: true,
    });

    const addOperationRowId01 = ref(1);
    const addOperationRowId02 = ref(2);
    const addOperationRowToReplace = ref(1);
    const addOperationValue01 = ref(1);
    const addOperationValue02 = ref(1);
    const multiplyOperationRowId = ref(1);
    const multiplyOperationValue = ref(1);
    const selectedOperationType = ref<OperationType>('multiply');

    const hasDuplicateAddSourceRows = computed((): boolean => addOperationRowId01.value === addOperationRowId02.value);

    const hasInvalidAddReplaceRow = computed(
        (): boolean =>
            addOperationRowToReplace.value !== addOperationRowId01.value &&
            addOperationRowToReplace.value !== addOperationRowId02.value
    );

    const isApplyDisabled = computed((): boolean => {
        if (selectedOperationType.value === 'multiply') {
            return !isFiniteCoefficient(multiplyOperationValue.value) || !isRowInRange(multiplyOperationRowId.value);
        }

        return (
            !isFiniteCoefficient(addOperationValue01.value) ||
            !isFiniteCoefficient(addOperationValue02.value) ||
            hasDuplicateAddSourceRows.value ||
            hasInvalidAddReplaceRow.value ||
            !isRowInRange(addOperationRowId01.value) ||
            !isRowInRange(addOperationRowId02.value)
        );
    });

    const matrixRowLength = computed(() => matrix.value.size);

    const applyTransformation = (): void => {
        if (isApplyDisabled.value) {
            return;
        }

        const result = applyMatrixTransformation({
            matrix: matrix.value,
            transformation: buildTransformation(),
        });

        matrix.value = result.matrix;
        emit('transformation-applied', result.steps);
    };

    const buildTransformation = (): MatrixTransformation => {
        if (selectedOperationType.value === 'multiply') {
            return {
                type: 'multiply',
                rowId: multiplyOperationRowId.value,
                multiplier: multiplyOperationValue.value,
            };
        }

        return {
            type: 'add',
            coefficient01: addOperationValue01.value,
            rowId01: addOperationRowId01.value,
            coefficient02: addOperationValue02.value,
            rowId02: addOperationRowId02.value,
            rowIdToReplace: addOperationRowToReplace.value,
        };
    };

    const keepRowSizeBetweenOneAndMatrixSize = (): void => {
        addOperationRowId01.value = keepInRange(addOperationRowId01.value);
        addOperationRowId02.value = keepInRange(addOperationRowId02.value);
        addOperationRowToReplace.value = keepInRange(addOperationRowToReplace.value);
        multiplyOperationRowId.value = keepInRange(multiplyOperationRowId.value);
    };

    /**
     * Keeps the row ID within the range of the matrix.
     */
    const keepInRange = (rowId: number): number => Math.min(Math.max(rowId, 1), matrixRowLength.value);

    const formatCurrentMatrix = (): string => {
        return formatMatrix(Array.from(matrix.value.values()));
    };

    // '' and '-' are not finite. Number.isFinite does not coerce, so an empty field is not treated as 0.
    const isFiniteCoefficient = (coefficient: number): boolean => Number.isFinite(coefficient);

    const isRowInRange = (rowId: number): boolean => rowId >= 1 && rowId <= matrixRowLength.value;

    // Defaults include row 2. A one-row matrix has no such option, and the model would otherwise stay at 2.
    watch(
        matrixRowLength,
        (): void => {
            keepRowSizeBetweenOneAndMatrixSize();
        },
        { immediate: true }
    );
</script>

<style scoped>
    .matrix-number-input {
        width: 4.5rem;
    }
</style>
