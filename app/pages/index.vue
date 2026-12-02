<template>
    <div class="container">
        <div v-if="isMatrixInitialized" class="row g-4" data-name="add-transformations">
            <div class="col-lg-6">
                <EditingForm v-model:matrix="matrix" @transformation-applied="onTransformationApplied" />
            </div>
            <div v-if="isLocalStorageEnabled" class="col-lg-6">
                <MatrixHistorySidebar :history="history" />
            </div>
        </div>
        <div v-else class="card shadow-sm" data-name="initial-data-entry">
            <div class="card-body">
                <p class="mb-3">Let's get started! Enter the matrix data then click the "Start transformations" button.</p>
                <div>
                    <label class="form-label fw-semibold" for="row-count">Row count:</label>
                    <input id="row-count" class="ms-2" type="number" v-model="rowCountDraft" @change="commitRowCount" />
                    <br />
                    <label class="form-label fw-semibold" for="column-count">Column count:</label>
                    <input
                        id="column-count"
                        class="ms-2"
                        type="number"
                        v-model="columnCountDraft"
                        @change="commitColumnCount"
                    />
                </div>
                <div class="mb-3">
                    <label class="form-label fw-semibold" for="matrix-data"> Matrix data </label>
                    <div id="matrix-data" class="d-flex flex-column gap-2">
                        <div
                            v-for="row in roundToGreaterThanZero(matrixRowLength)"
                            :key="row"
                            class="row g-2 align-items-center"
                        >
                            <div class="col-auto text-body-secondary small">Row {{ row }}</div>
                            <div class="col">
                                <EditableMatrixRow
                                    :row-data="getMatrixRow(row)"
                                    @update:row-data="setMatrixRow(row, $event)"
                                />
                            </div>
                        </div>
                    </div>
                </div>
                <div class="mb-3">
                    <span
                        ref="addIdentityMatrixTooltipHost"
                        class="d-inline-block"
                        :tabindex="isRectangularMatrix ? -1 : undefined"
                    >
                        <button
                            :disabled="isRectangularMatrix"
                            type="button"
                            class="btn btn-primary"
                            @click="addIdentityMatrix"
                            :tabindex="isRectangularMatrix ? -1 : undefined"
                        >
                            Add identity matrix
                        </button>
                    </span>
                </div>
                <button
                    :disabled="showWarningModal.open"
                    type="button"
                    class="btn btn-success"
                    @click="startTransformations"
                >
                    Start transformations
                </button>
            </div>
        </div>
        <div class="mt-4">
            <button :disabled="!isMatrixInitialized" type="button" class="btn btn-danger" @click="startOver">
                Start over
            </button>
        </div>
        <ContentModal v-model:open="showWarningModal.open" :content="showWarningModal.content" />
        <ConfirmModal :open="confirmModal.open" :content="confirmModal.content" @answer="answerConfirmation" />
    </div>
</template>

<script setup lang="ts">
    import type { Tooltip } from 'bootstrap';
    import type { Ref } from 'vue';
    import type { MatrixTransformationStep } from '../types/matrix-transformation';

    useSeoMeta({
        title: 'Matrix Helper',
        description: 'Avoid common mistakes with matrix operations',
    });

    const {
        addIdentityMatrix,
        showWarningModal,
        changeColumnCount,
        changeRowCount,
        getMatrixRow,
        isMatrixInitialized,
        matrix,
        matrixColumnLength,
        matrixRowLength,
        resetMatrix,
        roundToGreaterThanZero,
        setMatrixRow,
    } = await useMatrixData();

    const { answerConfirmation, askConfirmation, confirmModal } = useConfirmModal();

    const { history, isLocalStorageEnabled, recordSteps, resetHistory, startHistory } = useMatrixHistory();

    const columnCountDraft = ref(String(matrixColumnLength.value));
    const rowCountDraft = ref(String(matrixRowLength.value));

    const isRectangularMatrix = computed((): boolean => matrixColumnLength.value !== matrixRowLength.value);

    const addIdentityMatrixTooltipHost = ref<HTMLElement | null>(null);

    let addIdentityMatrixTooltip: Tooltip | undefined;

    const syncAddIdentityMatrixTooltip = async (): Promise<void> => {
        addIdentityMatrixTooltip?.dispose();
        addIdentityMatrixTooltip = undefined;

        const host = addIdentityMatrixTooltipHost.value;
        if (!isRectangularMatrix.value || host === null) {
            return;
        }

        const { Tooltip: BootstrapTooltip } = await import('bootstrap');
        addIdentityMatrixTooltip = new BootstrapTooltip(host, {
            title: "Can't add an identity matrix to a rectangular matrix.",
        });
    };

    watch(isRectangularMatrix, (): void => {
        nextTick(() => {
            void syncAddIdentityMatrixTooltip();
        });
    });

    onMounted((): void => {
        void syncAddIdentityMatrixTooltip();
        const latestEntry = history.value.at(-1);
        if (latestEntry !== undefined) {
            isMatrixInitialized.value = true;
            matrix.value = new Map(latestEntry.matrix);
        }
    });

    onUnmounted((): void => {
        addIdentityMatrixTooltip?.dispose();
    });

    /**
     * Checks if the input is a valid number and commits it to the matrix.
     */
    const commitDimensionCount = ({
        event,
        draft,
        committedCount,
    }: {
        event: Event;
        draft: Ref<string>;
        committedCount: Ref<number>;
    }): void => {
        const parsedCount = (event.target as HTMLInputElement).valueAsNumber;

        // '' and an unfinished '-' are both NaN. Assigning either would round the count to 1 and drop data.
        if (!Number.isFinite(parsedCount)) {
            draft.value = String(committedCount.value);

            return;
        }

        committedCount.value = parsedCount;
    };

    const commitColumnCount = (event: Event): void => {
        commitDimensionCount({
            event,
            draft: columnCountDraft,
            committedCount: matrixColumnLength,
        });
    };

    const commitRowCount = (event: Event): void => {
        commitDimensionCount({
            event,
            draft: rowCountDraft,
            committedCount: matrixRowLength,
        });
    };

    watch(matrixRowLength, (): void => {
        rowCountDraft.value = String(matrixRowLength.value);
        changeRowCount();
    });

    watch(matrixColumnLength, (): void => {
        columnCountDraft.value = String(matrixColumnLength.value);
        changeColumnCount();
    });

    const onTransformationApplied = (steps: MatrixTransformationStep[]): void => {
        recordSteps({ steps });
    };

    const startTransformations = (): void => {
        startHistory({ matrix: matrix.value });
        isMatrixInitialized.value = true;
    };

    const startOver = async (): Promise<void> => {
        const userAgreed = await askConfirmation({ content: 'Are you sure?  This resets your matrix.' });
        if (userAgreed) {
            isMatrixInitialized.value = false;
            resetMatrix();
            resetHistory();
        }
    };
</script>
