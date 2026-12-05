<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import { storeToRefs } from "pinia";
import {
  BOARD_STATUSES,
  type Board,
  type BoardStatus,
  type CreateBoardInput
} from "../../shared/types/board";
import { BOARD_STATUS_LABELS, formatBytes, formatDate } from "../utils/boardDisplay";
import { useProjectStore } from "../stores/projectStore";

type OptionalNumericField = number | string | null;
type OptionalBooleanField = boolean | null;

interface BoardForm {
  name: string;
  description: string;
  status: BoardStatus;
  chipModel: string;
  chipRevision: OptionalNumericField;
  chipVariant: string;
  chipFamily: OptionalNumericField;
  chipFamilyHex: string;
  macAddress: string;
  flashSizeBytes: OptionalNumericField;
  flashSizeLabel: string;
  flashChipId: OptionalNumericField;
  flashChipIdHex: string;
  flashManufacturerId: OptionalNumericField;
  flashManufacturerIdHex: string;
  flashManufacturerName: string;
  flashDeviceId: OptionalNumericField;
  flashDeviceIdHex: string;
  psramSizeBytes: OptionalNumericField;
  psramDetected: OptionalBooleanField;
  crystalFrequency: string;
  securityFlags: OptionalNumericField;
  securityFlagsHex: string;
  flashCryptCnt: OptionalNumericField;
  flashCryptCntHex: string;
  securityKeyPurposes: string;
  securityChipId: OptionalNumericField;
  securityApiVersion: OptionalNumericField;
  secureBootEnabled: OptionalBooleanField;
  flashEncryptionEnabled: OptionalBooleanField;
  bootloaderOffset: OptionalNumericField;
  bootloaderOffsetHex: string;
  boardType: string;
  manufacturer: string;
  purchaseUrl: string;
  physicalLocation: string;
  projectId: string;
  lastConnectedAt: string;
  notes: string;
}

const props = withDefaults(defineProps<{
  modelValue: boolean;
  board: Board | null;
  duplicateFrom?: Board | null;
  coverImageBusy?: boolean;
  coverImageError?: string | null;
  locationOptions?: string[];
  saving?: boolean;
  saveError?: string | null;
}>(), {
  duplicateFrom: null,
  coverImageBusy: false,
  coverImageError: null,
  locationOptions: () => [],
  saving: false,
  saveError: null
});

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  "choose-cover": [board: Board];
  "drop-cover": [board: Board, file: File];
  "remove-cover": [board: Board];
  save: [input: CreateBoardInput];
}>();

const form = reactive<BoardForm>(emptyForm());
const coverImageDataUrl = ref<string | null>(null);
const coverImageLoading = ref(false);
const coverImageLoadError = ref<string | null>(null);
const coverImageViewerOpen = ref(false);
const coverImageDragActive = ref(false);
const projectStore = useProjectStore();
const { projects } = storeToRefs(projectStore);
const isEditing = computed(() => Boolean(props.board));
const title = computed(() => {
  if (props.duplicateFrom) {
    return "Duplicate board";
  }

  return isEditing.value ? "Edit board" : "Add board";
});
const scanDetectedTooltip = "Detected automatically during a board scan";
const statusOptions = BOARD_STATUSES.map((status) => ({
  title: BOARD_STATUS_LABELS[status],
  value: status
}));
const projectOptions = computed(() => [
  { title: "No project", value: "" },
  ...projects.value.map((project) => ({
    title: project.name,
    value: project.id
  }))
]);
const booleanOptions = [
  { title: "Unknown", value: null },
  { title: "Yes", value: true },
  { title: "No", value: false }
];
const recordId = computed(() => props.board?.id ?? "Not saved yet");
const createdAt = computed(() => formatDate(props.board?.createdAt ?? null));
const updatedAt = computed(() => formatDate(props.board?.updatedAt ?? null));
const coverImageActionBusy = computed(
  () => props.coverImageBusy || coverImageLoading.value
);
const displayedCoverImageError = computed(
  () => props.coverImageError ?? coverImageLoadError.value
);
let coverImageLoadToken = 0;

watch(
  () => [props.modelValue, props.board, props.duplicateFrom] as const,
  ([isOpen, board, duplicateFrom]) => {
    if (isOpen) {
      resetForm(board, duplicateFrom);
    }
  },
  { immediate: true }
);

watch(
  () => [props.modelValue, props.board?.coverImagePath ?? null] as const,
  ([isOpen, coverImagePath]) => {
    if (isOpen) {
      void loadCoverImage(coverImagePath);
      return;
    }

    coverImageDataUrl.value = null;
    coverImageLoadError.value = null;
    coverImageLoading.value = false;
    coverImageViewerOpen.value = false;
  },
  { immediate: true }
);

onMounted(() => {
  void projectStore.loadProjects();
});

function emptyForm(): BoardForm {
  return {
    name: "",
    description: "",
    status: "available",
    chipModel: "",
    chipRevision: null,
    chipVariant: "",
    chipFamily: null,
    chipFamilyHex: "",
    macAddress: "",
    flashSizeBytes: null,
    flashSizeLabel: "",
    flashChipId: null,
    flashChipIdHex: "",
    flashManufacturerId: null,
    flashManufacturerIdHex: "",
    flashManufacturerName: "",
    flashDeviceId: null,
    flashDeviceIdHex: "",
    psramSizeBytes: null,
    psramDetected: null,
    crystalFrequency: "",
    securityFlags: null,
    securityFlagsHex: "",
    flashCryptCnt: null,
    flashCryptCntHex: "",
    securityKeyPurposes: "",
    securityChipId: null,
    securityApiVersion: null,
    secureBootEnabled: null,
    flashEncryptionEnabled: null,
    bootloaderOffset: null,
    bootloaderOffsetHex: "",
    boardType: "",
    manufacturer: "",
    purchaseUrl: "",
    physicalLocation: "",
    projectId: "",
    lastConnectedAt: "",
    notes: ""
  };
}

function resetForm(board: Board | null, duplicateFrom: Board | null): void {
  if (duplicateFrom) {
    const draft: BoardForm = {
      ...emptyForm(),
      name: `${duplicateFrom.name} (copy)`,
      description: duplicateFrom.description ?? "",
      boardType: duplicateFrom.boardType ?? "",
      manufacturer: duplicateFrom.manufacturer ?? "",
      purchaseUrl: duplicateFrom.purchaseUrl ?? "",
      chipModel: duplicateFrom.chipModel ?? "",
      flashSizeBytes: duplicateFrom.flashSizeBytes,
      psramSizeBytes: duplicateFrom.psramSizeBytes
    };
    Object.assign(form, draft);
    return;
  }

  const next = board
    ? {
        name: board.name,
        description: board.description ?? "",
        status: board.status,
        chipModel: board.chipModel ?? "",
        chipRevision: board.chipRevision,
        chipVariant: board.chipVariant ?? "",
        chipFamily: board.chipFamily,
        chipFamilyHex: board.chipFamilyHex ?? "",
        macAddress: board.macAddress ?? "",
        flashSizeBytes: board.flashSizeBytes,
        flashSizeLabel: board.flashSizeLabel ?? "",
        flashChipId: board.flashChipId,
        flashChipIdHex: board.flashChipIdHex ?? "",
        flashManufacturerId: board.flashManufacturerId,
        flashManufacturerIdHex: board.flashManufacturerIdHex ?? "",
        flashManufacturerName: board.flashManufacturerName ?? "",
        flashDeviceId: board.flashDeviceId,
        flashDeviceIdHex: board.flashDeviceIdHex ?? "",
        psramSizeBytes: board.psramSizeBytes,
        psramDetected: board.psramDetected,
        crystalFrequency: board.crystalFrequency ?? "",
        securityFlags: board.securityFlags,
        securityFlagsHex: board.securityFlagsHex ?? "",
        flashCryptCnt: board.flashCryptCnt,
        flashCryptCntHex: board.flashCryptCntHex ?? "",
        securityKeyPurposes: formatNumberArray(board.securityKeyPurposes),
        securityChipId: board.securityChipId,
        securityApiVersion: board.securityApiVersion,
        secureBootEnabled: board.secureBootEnabled,
        flashEncryptionEnabled: board.flashEncryptionEnabled,
        bootloaderOffset: board.bootloaderOffset,
        bootloaderOffsetHex: board.bootloaderOffsetHex ?? "",
        boardType: board.boardType ?? "",
        manufacturer: board.manufacturer ?? "",
        purchaseUrl: board.purchaseUrl ?? "",
        physicalLocation: board.physicalLocation ?? "",
        projectId: board.projectId ?? "",
        lastConnectedAt: board.lastConnectedAt ?? "",
        notes: board.notes ?? ""
      }
    : emptyForm();

  Object.assign(form, next);
}

function close(): void {
  coverImageViewerOpen.value = false;
  emit("update:modelValue", false);
}

async function loadCoverImage(localPath: string | null): Promise<void> {
  const token = ++coverImageLoadToken;
  coverImageDataUrl.value = null;
  coverImageLoadError.value = null;
  coverImageViewerOpen.value = false;

  if (!localPath) {
    coverImageLoading.value = false;
    return;
  }

  coverImageLoading.value = true;

  try {
    const dataUrl = await window.api.boardImages.readCoverDataUrl(localPath);

    if (token === coverImageLoadToken) {
      coverImageDataUrl.value = dataUrl;
    }
  } catch (caughtError) {
    if (token === coverImageLoadToken) {
      coverImageLoadError.value = getCoverImageError(
        caughtError,
        "The board photo could not be loaded."
      );
    }
  } finally {
    if (token === coverImageLoadToken) {
      coverImageLoading.value = false;
    }
  }
}

function chooseCoverImage(): void {
  if (props.board) {
    emit("choose-cover", props.board);
  }
}

function handleCoverDrag(event: DragEvent): void {
  if (!props.board || coverImageActionBusy.value) {
    return;
  }

  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = "copy";
  }

  coverImageDragActive.value = true;
}

function clearCoverDrag(): void {
  coverImageDragActive.value = false;
}

function dropCoverImage(event: DragEvent): void {
  coverImageDragActive.value = false;

  if (!props.board || coverImageActionBusy.value) {
    return;
  }

  const file = getDroppedImageFile(event);
  if (!file) {
    coverImageLoadError.value = "Drop a JPG, PNG, WebP, GIF, or BMP image.";
    return;
  }

  emit("drop-cover", props.board, file);
}

function removeCoverImage(): void {
  if (props.board) {
    emit("remove-cover", props.board);
  }
}

function openCoverImageViewer(): void {
  if (coverImageDataUrl.value) {
    coverImageViewerOpen.value = true;
  }
}

function save(): void {
  if (props.saving || !form.name.trim()) {
    return;
  }

  const input: CreateBoardInput = {
    name: form.name,
    description: form.description,
    status: form.status,
    chipModel: form.chipModel,
    chipRevision: normalizeNumber(form.chipRevision),
    chipVariant: form.chipVariant,
    chipFamily: normalizeNumber(form.chipFamily),
    chipFamilyHex: form.chipFamilyHex,
    macAddress: form.macAddress,
    flashSizeBytes: normalizeNumber(form.flashSizeBytes),
    flashSizeLabel: form.flashSizeLabel,
    flashChipId: normalizeNumber(form.flashChipId),
    flashChipIdHex: form.flashChipIdHex,
    flashManufacturerId: normalizeNumber(form.flashManufacturerId),
    flashManufacturerIdHex: form.flashManufacturerIdHex,
    flashManufacturerName: form.flashManufacturerName,
    flashDeviceId: normalizeNumber(form.flashDeviceId),
    flashDeviceIdHex: form.flashDeviceIdHex,
    psramSizeBytes: normalizeNumber(form.psramSizeBytes),
    psramDetected: form.psramDetected,
    crystalFrequency: form.crystalFrequency,
    securityFlags: normalizeNumber(form.securityFlags),
    securityFlagsHex: form.securityFlagsHex,
    flashCryptCnt: normalizeNumber(form.flashCryptCnt),
    flashCryptCntHex: form.flashCryptCntHex,
    securityKeyPurposes: normalizeNumberArray(form.securityKeyPurposes),
    securityChipId: normalizeNumber(form.securityChipId),
    securityApiVersion: normalizeNumber(form.securityApiVersion),
    secureBootEnabled: form.secureBootEnabled,
    flashEncryptionEnabled: form.flashEncryptionEnabled,
    bootloaderOffset: normalizeNumber(form.bootloaderOffset),
    bootloaderOffsetHex: form.bootloaderOffsetHex,
    boardType: form.boardType,
    manufacturer: form.manufacturer,
    purchaseUrl: form.purchaseUrl,
    physicalLocation: form.physicalLocation,
    projectId: form.projectId,
    lastConnectedAt: form.lastConnectedAt,
    notes: form.notes
  };

  emit("save", input);
}

function normalizeNumber(value: OptionalNumericField): number | null {
  if (value === "" || value === null || value === undefined) {
    return null;
  }

  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function normalizeNumberArray(value: string): number[] | null {
  const parts = value
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  if (!parts.length) {
    return null;
  }

  const numbers = parts.map(Number);
  return numbers.every(Number.isFinite) ? numbers.map(Math.trunc) : null;
}

function formatNumberArray(value: number[] | null): string {
  return value?.join(", ") ?? "";
}

function getCoverImageError(caughtError: unknown, fallback: string): string {
  return caughtError instanceof Error ? caughtError.message : fallback;
}

function getDroppedImageFile(event: DragEvent): File | null {
  const files = Array.from(event.dataTransfer?.files ?? []);
  return (
    files.find((file) =>
      file.type.startsWith("image/") || /\.(jpe?g|png|webp|gif|bmp)$/i.test(file.name)
    ) ?? null
  );
}
</script>

<template>
  <v-dialog
    :model-value="modelValue"
    max-width="980"
    persistent
    @update:model-value="emit('update:modelValue', $event)"
  >
    <v-card class="vault-edit-dialog-card">
      <v-card-title class="d-flex align-center justify-space-between">
        <span>{{ title }}</span>
        <v-btn
          icon="mdi-close"
          variant="text"
          aria-label="Close"
          :disabled="saving"
          @click="close"
        />
      </v-card-title>

      <v-divider />

      <v-card-text class="vault-edit-dialog-body">
        <v-alert v-if="saveError" type="error" variant="tonal" density="compact" class="mb-4">
          {{ saveError }}
        </v-alert>

        <template v-if="isEditing && board">
          <v-alert
            v-if="displayedCoverImageError"
            type="error"
            variant="tonal"
            density="compact"
            class="mb-4"
          >
            {{ displayedCoverImageError }}
          </v-alert>

          <div
            class="board-cover-panel cover-drop-target"
            :class="{ 'cover-drop-target--active': coverImageDragActive }"
            @dragenter.prevent="handleCoverDrag"
            @dragover.prevent="handleCoverDrag"
            @dragleave.prevent="clearCoverDrag"
            @drop.prevent.stop="dropCoverImage"
          >
            <div class="board-cover-preview">
              <button
                v-if="coverImageDataUrl"
                class="board-cover-viewer-trigger"
                type="button"
                :aria-label="`View ${board.coverImageFilename || 'board photo'}`"
                @click="openCoverImageViewer"
              >
                <v-img
                  :src="coverImageDataUrl"
                  alt=""
                  height="150"
                />
              </button>
              <div v-else class="board-cover-placeholder">
                <v-icon icon="mdi-image-plus-outline" size="34" color="secondary" />
                <div class="text-caption muted mt-1">No board photo</div>
              </div>
            </div>
            <div class="board-cover-body">
              <div class="section-title">Board photo</div>
              <div class="text-body-2 mt-1">
                {{ board.coverImageFilename || "Add a photo of the physical board, wiring, or enclosure." }}
              </div>
              <div
                v-if="board.coverImageSizeBytes !== null"
                class="text-caption muted mt-1"
              >
                {{ formatBytes(board.coverImageSizeBytes) }}
              </div>
              <div class="board-cover-actions">
                <v-btn
                  color="primary"
                  variant="tonal"
                  prepend-icon="mdi-image-plus-outline"
                  :loading="coverImageActionBusy"
                  @click="chooseCoverImage"
                >
                  {{ board.coverImagePath ? "Change photo" : "Add photo" }}
                </v-btn>
                <v-btn
                  v-if="board.coverImagePath"
                  variant="text"
                  color="error"
                  prepend-icon="mdi-image-remove-outline"
                  :disabled="coverImageActionBusy"
                  @click="removeCoverImage"
                >
                  Remove
                </v-btn>
              </div>
              <div class="text-caption muted mt-2">
                Drag an image here to update the board photo.
              </div>
            </div>
          </div>
        </template>

        <v-form @submit.prevent="save">
          <v-row>
            <v-col cols="12" md="8">
              <v-text-field
                v-model="form.name"
                label="Board name"
                required
                autofocus
              />
            </v-col>
            <v-col cols="12" md="4">
              <v-select
                v-model="form.status"
                :items="statusOptions"
                label="Status"
              />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field v-model="form.boardType" label="Board type" />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field v-model="form.manufacturer" label="Manufacturer" />
            </v-col>
            <v-col cols="12" md="6">
              <v-combobox
                v-model="form.physicalLocation"
                :items="locationOptions"
                auto-select-first
                clearable
                label="Location"
                prepend-inner-icon="mdi-map-marker-outline"
              />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field v-model="form.purchaseUrl" label="Purchase URL" />
            </v-col>
            <v-col cols="12">
              <v-textarea
                v-model="form.description"
                label="Description"
                rows="2"
                auto-grow
              />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="form.chipModel"
                append-inner-icon="mdi-radar"
                class="scan-detected-input"
                :hint="scanDetectedTooltip"
                label="Chip model"
              />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="form.macAddress"
                append-inner-icon="mdi-radar"
                class="scan-detected-input"
                :hint="scanDetectedTooltip"
                label="MAC address"
              />
            </v-col>
            <v-col cols="12" md="4">
              <v-select
                v-model="form.projectId"
                :items="projectOptions"
                label="Project"
              />
            </v-col>

            <template v-if="isEditing">
              <v-col cols="12">
                <v-divider class="my-2" />
                <div class="section-title section-title--with-icon">
                  <span>Detected chip</span>
                  <v-tooltip :text="scanDetectedTooltip" location="top">
                    <template #activator="{ props: tooltipProps }">
                      <v-icon
                        v-bind="tooltipProps"
                        class="scan-detected-section-icon"
                        icon="mdi-radar"
                        size="16"
                      />
                    </template>
                  </v-tooltip>
                </div>
              </v-col>
              <v-col cols="12" md="3">
                <v-text-field
                  v-model="form.chipRevision"
                  append-inner-icon="mdi-radar"
                  class="scan-detected-input"
                  :hint="scanDetectedTooltip"
                  label="Chip revision"
                  type="number"
                  min="0"
                />
              </v-col>
              <v-col cols="12" md="3">
                <v-text-field
                  v-model="form.chipVariant"
                  append-inner-icon="mdi-radar"
                  class="scan-detected-input"
                  :hint="scanDetectedTooltip"
                  label="Chip variant"
                />
              </v-col>
              <v-col cols="12" md="3">
                <v-text-field
                  v-model="form.chipFamily"
                  append-inner-icon="mdi-radar"
                  class="scan-detected-input"
                  :hint="scanDetectedTooltip"
                  label="Chip family constant"
                  type="number"
                  min="0"
                />
              </v-col>
              <v-col cols="12" md="3">
                <v-text-field
                  v-model="form.chipFamilyHex"
                  append-inner-icon="mdi-radar"
                  class="scan-detected-input"
                  :hint="scanDetectedTooltip"
                  label="Chip family hex"
                />
              </v-col>
            </template>

            <v-col cols="12" md="6">
              <v-text-field
                v-model="form.flashSizeBytes"
                append-inner-icon="mdi-radar"
                class="scan-detected-input"
                :hint="scanDetectedTooltip"
                label="Flash size bytes"
                type="number"
                min="0"
              />
            </v-col>
            <template v-if="isEditing">
              <v-col cols="12" md="6">
                <v-text-field
                  v-model="form.flashSizeLabel"
                  append-inner-icon="mdi-radar"
                  class="scan-detected-input"
                  :hint="scanDetectedTooltip"
                  label="Flash size label"
                />
              </v-col>
              <v-col cols="12">
                <div class="section-title section-title--with-icon">
                  <span>Flash chip</span>
                  <v-tooltip :text="scanDetectedTooltip" location="top">
                    <template #activator="{ props: tooltipProps }">
                      <v-icon
                        v-bind="tooltipProps"
                        class="scan-detected-section-icon"
                        icon="mdi-radar"
                        size="16"
                      />
                    </template>
                  </v-tooltip>
                </div>
              </v-col>
              <v-col cols="12" md="3">
                <v-text-field
                  v-model="form.flashChipId"
                  append-inner-icon="mdi-radar"
                  class="scan-detected-input"
                  :hint="scanDetectedTooltip"
                  label="Flash chip ID"
                  type="number"
                  min="0"
                />
              </v-col>
              <v-col cols="12" md="3">
                <v-text-field
                  v-model="form.flashChipIdHex"
                  append-inner-icon="mdi-radar"
                  class="scan-detected-input"
                  :hint="scanDetectedTooltip"
                  label="Flash chip ID hex"
                />
              </v-col>
              <v-col cols="12" md="3">
                <v-text-field
                  v-model="form.flashManufacturerId"
                  append-inner-icon="mdi-radar"
                  class="scan-detected-input"
                  :hint="scanDetectedTooltip"
                  label="Flash manufacturer ID"
                  type="number"
                  min="0"
                />
              </v-col>
              <v-col cols="12" md="3">
                <v-text-field
                  v-model="form.flashManufacturerIdHex"
                  append-inner-icon="mdi-radar"
                  class="scan-detected-input"
                  :hint="scanDetectedTooltip"
                  label="Flash manufacturer hex"
                />
              </v-col>
              <v-col cols="12" md="4">
                <v-text-field
                  v-model="form.flashManufacturerName"
                  append-inner-icon="mdi-radar"
                  class="scan-detected-input"
                  :hint="scanDetectedTooltip"
                  label="Flash manufacturer"
                />
              </v-col>
              <v-col cols="12" md="4">
                <v-text-field
                  v-model="form.flashDeviceId"
                  append-inner-icon="mdi-radar"
                  class="scan-detected-input"
                  :hint="scanDetectedTooltip"
                  label="Flash device ID"
                  type="number"
                  min="0"
                />
              </v-col>
              <v-col cols="12" md="4">
                <v-text-field
                  v-model="form.flashDeviceIdHex"
                  append-inner-icon="mdi-radar"
                  class="scan-detected-input"
                  :hint="scanDetectedTooltip"
                  label="Flash device ID hex"
                />
              </v-col>
            </template>

            <v-col cols="12" md="6">
              <v-text-field
                v-model="form.psramSizeBytes"
                append-inner-icon="mdi-radar"
                class="scan-detected-input"
                :hint="scanDetectedTooltip"
                label="PSRAM size bytes"
                type="number"
                min="0"
              />
            </v-col>
            <v-col v-if="isEditing" cols="12" md="6">
              <v-select
                v-model="form.psramDetected"
                :items="booleanOptions"
                class="scan-detected-input"
                prepend-inner-icon="mdi-radar"
                :hint="scanDetectedTooltip"
                label="PSRAM detected"
              />
            </v-col>
            <v-col cols="12" md="4">
              <v-text-field
                v-model="form.crystalFrequency"
                append-inner-icon="mdi-radar"
                class="scan-detected-input"
                :hint="scanDetectedTooltip"
                label="Crystal frequency"
              />
            </v-col>
            <template v-if="isEditing">
              <v-col cols="12">
                <div class="section-title section-title--with-icon">
                  <span>Security</span>
                  <v-tooltip :text="scanDetectedTooltip" location="top">
                    <template #activator="{ props: tooltipProps }">
                      <v-icon
                        v-bind="tooltipProps"
                        class="scan-detected-section-icon"
                        icon="mdi-radar"
                        size="16"
                      />
                    </template>
                  </v-tooltip>
                </div>
              </v-col>
              <v-col cols="12" md="4">
                <v-select
                  v-model="form.secureBootEnabled"
                  :items="booleanOptions"
                  class="scan-detected-input"
                  prepend-inner-icon="mdi-radar"
                  :hint="scanDetectedTooltip"
                  label="Secure boot"
                />
              </v-col>
              <v-col cols="12" md="4">
                <v-select
                  v-model="form.flashEncryptionEnabled"
                  :items="booleanOptions"
                  class="scan-detected-input"
                  prepend-inner-icon="mdi-radar"
                  :hint="scanDetectedTooltip"
                  label="Flash encryption"
                />
              </v-col>
              <v-col cols="12" md="4">
                <v-text-field
                  v-model="form.securityApiVersion"
                  append-inner-icon="mdi-radar"
                  class="scan-detected-input"
                  :hint="scanDetectedTooltip"
                  label="Security API version"
                  type="number"
                  min="0"
                />
              </v-col>
              <v-col cols="12" md="3">
                <v-text-field
                  v-model="form.securityFlags"
                  append-inner-icon="mdi-radar"
                  class="scan-detected-input"
                  :hint="scanDetectedTooltip"
                  label="Security flags"
                  type="number"
                  min="0"
                />
              </v-col>
              <v-col cols="12" md="3">
                <v-text-field
                  v-model="form.securityFlagsHex"
                  append-inner-icon="mdi-radar"
                  class="scan-detected-input"
                  :hint="scanDetectedTooltip"
                  label="Security flags hex"
                />
              </v-col>
              <v-col cols="12" md="3">
                <v-text-field
                  v-model="form.flashCryptCnt"
                  append-inner-icon="mdi-radar"
                  class="scan-detected-input"
                  :hint="scanDetectedTooltip"
                  label="Flash crypt count"
                  type="number"
                  min="0"
                />
              </v-col>
              <v-col cols="12" md="3">
                <v-text-field
                  v-model="form.flashCryptCntHex"
                  append-inner-icon="mdi-radar"
                  class="scan-detected-input"
                  :hint="scanDetectedTooltip"
                  label="Flash crypt count hex"
                />
              </v-col>
              <v-col cols="12" md="6">
                <v-text-field
                  v-model="form.securityKeyPurposes"
                  append-inner-icon="mdi-radar"
                  class="scan-detected-input"
                  :hint="scanDetectedTooltip"
                  label="Security key purposes"
                />
              </v-col>
              <v-col cols="12" md="6">
                <v-text-field
                  v-model="form.securityChipId"
                  append-inner-icon="mdi-radar"
                  class="scan-detected-input"
                  :hint="scanDetectedTooltip"
                  label="Security chip ID"
                  type="number"
                  min="0"
                />
              </v-col>
              <v-col cols="12">
                <div class="section-title section-title--with-icon">
                  <span>Bootloader</span>
                  <v-tooltip :text="scanDetectedTooltip" location="top">
                    <template #activator="{ props: tooltipProps }">
                      <v-icon
                        v-bind="tooltipProps"
                        class="scan-detected-section-icon"
                        icon="mdi-radar"
                        size="16"
                      />
                    </template>
                  </v-tooltip>
                </div>
              </v-col>
              <v-col cols="12" md="6">
                <v-text-field
                  v-model="form.bootloaderOffset"
                  append-inner-icon="mdi-radar"
                  class="scan-detected-input"
                  :hint="scanDetectedTooltip"
                  label="Bootloader offset"
                  type="number"
                  min="0"
                />
              </v-col>
              <v-col cols="12" md="6">
                <v-text-field
                  v-model="form.bootloaderOffsetHex"
                  append-inner-icon="mdi-radar"
                  class="scan-detected-input"
                  :hint="scanDetectedTooltip"
                  label="Bootloader offset hex"
                />
              </v-col>
            </template>

            <template v-if="isEditing">
              <v-col cols="12">
                <div class="section-title">Record</div>
              </v-col>
              <v-col cols="12" md="6">
                <v-text-field v-model="form.lastConnectedAt" label="Last connected at" />
              </v-col>
              <v-col cols="12" md="4">
                <v-text-field :model-value="recordId" label="Board ID" readonly />
              </v-col>
              <v-col cols="12" md="4">
                <v-text-field :model-value="createdAt" label="Created" readonly />
              </v-col>
              <v-col cols="12" md="4">
                <v-text-field :model-value="updatedAt" label="Updated" readonly />
              </v-col>
            </template>

            <v-col cols="12">
              <v-textarea v-model="form.notes" label="Notes" rows="4" auto-grow />
            </v-col>
          </v-row>
        </v-form>
      </v-card-text>

      <v-divider />

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" :disabled="saving" @click="close">Cancel</v-btn>
        <v-btn
          color="primary"
          prepend-icon="mdi-content-save"
          :loading="saving"
          :disabled="saving || !form.name.trim()"
          @click="save"
        >
          Save board
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>

  <v-dialog v-model="coverImageViewerOpen" max-width="96vw">
    <v-card class="cover-viewer-card">
      <v-card-title class="cover-viewer-title">
        <span>{{ board?.coverImageFilename || "Board photo" }}</span>
        <v-btn
          icon="mdi-close"
          variant="text"
          aria-label="Close board photo"
          @click="coverImageViewerOpen = false"
        />
      </v-card-title>
      <v-divider />
      <v-card-text class="cover-viewer-body">
        <img
          v-if="coverImageDataUrl"
          class="cover-viewer-image"
          :src="coverImageDataUrl"
          :alt="board?.coverImageFilename || 'Board photo'"
        >
      </v-card-text>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.section-title {
  color: var(--vault-muted);
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: uppercase;
}

.section-title--with-icon {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.scan-detected-section-icon,
.scan-detected-input :deep(.v-field__append-inner .v-icon),
.scan-detected-input :deep(.v-field__prepend-inner .v-icon) {
  color: rgb(var(--v-theme-primary));
  opacity: 0.9;
}

.board-cover-panel {
  position: relative;
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  gap: 16px;
  align-items: stretch;
  margin-bottom: 18px;
  border-radius: 8px;
}

.cover-drop-target {
  outline: 1px dashed transparent;
  outline-offset: 4px;
  transition:
    background-color 140ms ease,
    outline-color 140ms ease;
}

.cover-drop-target--active {
  background: rgba(var(--v-theme-primary), 0.08);
  outline-color: rgba(var(--v-theme-primary), 0.72);
}

.board-cover-preview {
  display: grid;
  min-height: 150px;
  overflow: hidden;
  border: 1px solid var(--vault-border);
  border-radius: 8px;
  background:
    linear-gradient(135deg, rgba(var(--v-theme-primary), 0.1), rgba(var(--v-theme-accent), 0.08)),
    var(--vault-cover-bg);
}

.board-cover-viewer-trigger {
  display: grid;
  width: 100%;
  height: 100%;
  min-height: 150px;
  place-items: center;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: zoom-in;
}

.board-cover-viewer-trigger:focus-visible {
  outline: 3px solid rgb(var(--v-theme-primary));
  outline-offset: -3px;
}

.board-cover-viewer-trigger :deep(.v-img) {
  width: 100%;
  height: 100% !important;
}

.board-cover-viewer-trigger :deep(.v-img__img) {
  object-fit: contain;
  object-position: center center;
}

.board-cover-placeholder {
  display: grid;
  min-height: 150px;
  place-items: center;
  align-content: center;
}

.board-cover-body {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
}

.board-cover-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
}

.cover-viewer-card {
  display: flex;
  width: min(96vw, 1200px);
  max-width: 96vw;
  max-height: 92vh;
  flex-direction: column;
}

.cover-viewer-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex: 0 0 auto;
  min-width: 0;
}

.cover-viewer-body {
  display: grid;
  min-height: 0;
  flex: 1 1 auto;
  place-items: center;
  overflow: hidden;
  padding: 12px;
}

.cover-viewer-image {
  display: block;
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: calc(92vh - 72px);
  object-fit: contain;
}
</style>
