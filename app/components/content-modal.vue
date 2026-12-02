<template>
    <Teleport to="body">
        <div
            v-if="open"
            ref="modalRoot"
            class="modal fade show"
            style="display: block"
            tabindex="-1"
            role="dialog"
            aria-modal="true"
            :aria-label="content"
        >
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-body">
                        <p class="mb-0">⚠️ {{ content }}</p>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-primary" @click="dismiss">OK</button>
                    </div>
                </div>
            </div>
        </div>
        <div v-if="open" class="modal-backdrop fade show"></div>
    </Teleport>
</template>

<script setup lang="ts">
    import { keepFocusInsideDialog, setPageBehindDialogBlocked } from '../utils/modal-layer';

    defineProps<{
        content: string;
    }>();

    const open = defineModel<boolean>('open', { required: true });
    const modalRoot = ref<HTMLDivElement | null>(null);

    const dismissKeys = new Set(['Enter', 'Escape', 'NumpadEnter']);

    watch(open, async (isOpen): Promise<void> => {
        setPageBehindDialogBlocked(isOpen);

        if (isOpen) {
            window.addEventListener('keydown', onWindowKeyDown, true);
            await nextTick();
            modalRoot.value?.focus();
            return;
        }

        window.removeEventListener('keydown', onWindowKeyDown, true);
    });

    onUnmounted((): void => {
        setPageBehindDialogBlocked(false);
        window.removeEventListener('keydown', onWindowKeyDown, true);
    });

    const onWindowKeyDown = (event: KeyboardEvent): void => {
        if (!open.value) {
            return;
        }

        keepFocusInsideDialog({ event, dialog: modalRoot.value });

        if (!dismissKeys.has(event.key)) {
            return;
        }

        event.preventDefault();
        dismiss();
    };

    const dismiss = (): void => {
        open.value = false;
    };
</script>
