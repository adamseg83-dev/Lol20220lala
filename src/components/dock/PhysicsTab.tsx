import React, { useCallback, useRef, useState } from 'react';
import {
  Check,
  ClipboardCopy,
  ClipboardPaste,
  Download,
  Lock,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  Unlock,
  Upload,
  Zap,
} from 'lucide-react';
import {
  PhysicsEngineMode,
  SecondJiggleConfig,
  SecondJiggleCustomPreset,
  SecondJigglePresetId,
  TapJiggleZone,
  ZZZCustomPreset,
  ZZZPartKey,
  ZZZPhysicsConfig,
  ZZZPresetId,
} from '../../types';
import {
  clonePartOverrides,
  createZZZPresetConfig,
  DEFAULT_ZZZ_PART_OVERRIDES,
  exportZZZPresetCode,
  parseZZZPresetCode,
  ZZZ_PRESETS,
} from '../../mmd/ZZZPhysicsEngine';
import {
  createSecondPresetConfig,
  exportSecondPresetCode,
  parseSecondPresetCode,
  SECOND_PRESETS,
  SecondNumericKey,
} from '../../mmd/SecondJigglePhysicsEngine';
import { SECOND_VERTICAL_GROUPS } from './secondPhysicsProps';
import { SliderRow } from './SliderRow';

export interface PhysicsTabProps {
  physicsEngineMode: PhysicsEngineMode;
  onPhysicsEngineModeChange: (mode: PhysicsEngineMode) => void;
  zzzPhysics: ZZZPhysicsConfig;
  secondPhysics: SecondJiggleConfig;
  zzzCustomPresets: ZZZCustomPreset[];
  secondCustomPresets: SecondJiggleCustomPreset[];
  onZzzCustomPresetsChange: (list: ZZZCustomPreset[]) => void;
  onSecondCustomPresetsChange: (list: SecondJiggleCustomPreset[]) => void;
  physicsFrozen: boolean;
  onTogglePhysicsFrozen: () => void;
  locked: boolean;
  onToggleLock: () => void;
  onPhysicsChange: (cfg: ZZZPhysicsConfig) => void;
  onSecondPhysicsChange: (cfg: SecondJiggleConfig) => void;
  onTriggerImpulse: (target: TapJiggleZone) => void;
  onExportVaultBackup: () => void;
  onImportVaultBackup: (file: File) => Promise<void>;
  vaultUpdatedAt: number;
}

interface ZZZPropertyDef {
  key: Exclude<keyof ZZZPhysicsConfig, 'enabled' | 'presetId' | 'parts'>;
  label: string;
  description: string;
  min: number;
  max: number;
  step: number;
  unit: string;
  rose?: boolean;
  testZone?: TapJiggleZone;
}

interface ZZZPropertyGroup {
  id: string;
  title: string;
  subtitle: string;
  borderClass: string;
  titleClass: string;
  items: ZZZPropertyDef[];
}

// All 20 Adjustable Properties for ZZZ 120FPS
const ZZZ_VERTICAL_GROUPS: ZZZPropertyGroup[] = [
  {
    id: 'body',
    title: '01. Ass, Boobs & Body Jiggle',
    subtitle: 'Pick how much each body part bounces and how fast it snaps back',
    borderClass: 'border-[#ff4fd8]/70',
    titleClass: 'neon-pink',
    items: [
      {
        key: 'gluteBounce',
        label: '01. Ass Jiggle Amount',
        description:
          'Controls how big the butt bounce is when walking, dancing, or poked. Slide left (0) = butt stays completely still. Slide right (2.5) = big, soft butt bounce and side sway.',
        min: 0.0,
        max: 2.5,
        step: 0.05,
        unit: 'x',
        rose: true,
        testZone: 'hips',
      },
      {
        key: 'gluteRecoil',
        label: '02. Ass Snap-Back Speed',
        description:
          'Controls how fast the butt pulls back into shape after bouncing. Slide left (0.5) = slow, soft jelly jiggle. Slide right (2.0) = quick, firm, tight snap back.',
        min: 0.5,
        max: 2.0,
        step: 0.05,
        unit: 'x',
        rose: true,
      },
      {
        key: 'chestBounce',
        label: '03. Boob Jiggle Amount',
        description:
          'Controls how big the boobs bounce up, down, and squeeze toward the middle. Slide left (0) = boobs do not move. Slide right (2.5) = large, bouncy movement.',
        min: 0.0,
        max: 2.5,
        step: 0.05,
        unit: 'x',
        rose: true,
        testZone: 'chest',
      },
      {
        key: 'chestRecoil',
        label: '04. Boob Snap-Back Speed',
        description:
          'Controls how fast the boobs spring back to rest after each bounce. Slide left (0.5) = slow, heavy swing. Slide right (2.0) = quick, bouncy snap back.',
        min: 0.5,
        max: 2.0,
        step: 0.05,
        unit: 'x',
      },
      {
        key: 'thighWave',
        label: '05. Thigh Soft Shake',
        description:
          'Makes the upper leg skin shake gently when footsteps hit the ground or hips move. Slide left (0) = firm thighs with no shake. Slide right (2.4) = soft thigh wobble on every step.',
        min: 0.0,
        max: 2.4,
        step: 0.05,
        unit: 'x',
        rose: true,
        testZone: 'thigh_l',
      },
      {
        key: 'bellySquish',
        label: '06. Belly Breathing & Softness',
        description:
          'Makes the stomach rise and fall slowly like breathing, and squish softly when landing. Slide left (0) = flat stiff stomach. Slide right (2.2) = clear breathing and soft tummy jiggle.',
        min: 0.0,
        max: 2.2,
        step: 0.05,
        unit: 'x',
        testZone: 'belly',
      },
    ],
  },
  {
    id: 'solver',
    title: '02. Overall Bounce Speed & Feel',
    subtitle: 'Controls how tight, slow, fast, or reactive ALL body physics feel together',
    borderClass: 'border-[#ffe135]/70',
    titleClass: 'neon-amber',
    items: [
      {
        key: 'stiffness',
        label: '07. Bounce Tightness',
        description:
          'Controls how tight all springs feel across the whole body. Slide left (1.0) = very loose, slow, heavy jiggle. Slide right (8.0) = tight, fast, snappy bounce.',
        min: 1.0,
        max: 8.0,
        step: 0.05,
        unit: ' Hz',
      },
      {
        key: 'damping',
        label: '08. How Fast Jiggle Stops',
        description:
          'Controls how many times it keeps shaking before stopping. Slide left (0.04) = keeps wobbling like soft jelly for a long time. Slide right (0.85) = stops shaking right away after 1 bounce.',
        min: 0.04,
        max: 0.85,
        step: 0.01,
        unit: '',
      },
      {
        key: 'inertia',
        label: '09. Move Sensitivity',
        description:
          'Controls how easily small dance moves start a bounce. Slide left (0) = needs huge jumps to jiggle. Slide right (2.5) = even tiny walks or turns make everything bounce strongly.',
        min: 0.0,
        max: 2.5,
        step: 0.05,
        unit: 'x',
      },
      {
        key: 'impactSnap',
        label: '10. ZZZ Stop & Turn Punch',
        description:
          'Gives the special Zenless Zone Zero pop when a character suddenly stops, lands, or turns around. Slide left (0) = gentle smooth stop. Slide right (2.5) = sharp, punchy rebound bounce.',
        min: 0.0,
        max: 2.5,
        step: 0.05,
        unit: 'x',
        rose: true,
        testZone: 'all',
      },
      {
        key: 'railClamp',
        label: '11. Max Bounce Limit',
        description:
          'Safety limit that stops parts from flying too far during crazy fast spins. Slide left (0.2) = keeps bounce small and controlled. Slide right (1.5) = lets soft parts swing as big as possible.',
        min: 0.2,
        max: 1.5,
        step: 0.02,
        unit: 'x',
      },
    ],
  },
  {
    id: 'squash',
    title: '03. Squish, Stretch & Weight',
    subtitle: 'Makes soft body areas stretch, bulge sideways, hang naturally, and ripple',
    borderClass: 'border-[#00f5ff]/65',
    titleClass: 'neon-cyan',
    items: [
      {
        key: 'squashStretch',
        label: '12. Soft Stretch & Squish',
        description:
          'Stretches boobs and butt slightly longer when dropping down, and squashes them wider when bouncing up. Slide left (0) = rigid shape. Slide right (2.0) = extra soft, elastic squish.',
        min: 0.0,
        max: 2.0,
        step: 0.05,
        unit: 'x',
        rose: true,
      },
      {
        key: 'volumePreserve',
        label: '13. Side Bulge When Pressed',
        description:
          'When boobs or butt push inward, this makes them bulge out to the sides naturally like real soft flesh instead of shrinking flat. Higher = rounder, fuller side squish.',
        min: 0.0,
        max: 1.5,
        step: 0.05,
        unit: 'x',
        rose: true,
      },
      {
        key: 'gravitySag',
        label: '14. Gravity Pull (Weight)',
        description:
          'Pulls boobs, butt, hair, and skirts gently downward so they feel like they have real weight. Slide left (0) = floats weightless like in space. Slide right (1.6) = heavy natural droop.',
        min: 0.0,
        max: 1.6,
        step: 0.05,
        unit: 'x',
      },
      {
        key: 'softnessWave',
        label: '15. Extra Surface Ripple',
        description:
          'Adds a tiny second jelly wave across the skin right after the main bounce hits, making curves look super soft instead of solid rubber. Higher = softer after-ripple.',
        min: 0.0,
        max: 2.5,
        step: 0.05,
        unit: 'x',
        rose: true,
      },
    ],
  },
  {
    id: 'cloth',
    title: '04. Hair, Skirt & Stage Wind',
    subtitle: 'Controls hair flow, skirt lift, spin fling, anti-clip protection, and breeze',
    borderClass: 'border-[#00ffaa]/60',
    titleClass: 'neon-green',
    items: [
      {
        key: 'hairFlow',
        label: '16. Hair & Twin-Tail Swing',
        description:
          'Controls how much hair, twin-tails, bangs, and ribbons flow when the head moves. Slide left (0) = stiff hair. Slide right (2.4) = light, flowy anime hair movement.',
        min: 0.0,
        max: 2.4,
        step: 0.05,
        unit: 'x',
      },
      {
        key: 'skirtFlare',
        label: '17. Skirt & Cloth Movement',
        description:
          'Controls how easily skirts, dresses, capes, and sleeves swing and lift during motion. Slide left (0) = stiff clothes. Slide right (2.4) = light, flowing fabric.',
        min: 0.0,
        max: 2.4,
        step: 0.05,
        unit: 'x',
      },
      {
        key: 'centrifugalWhip',
        label: '18. Spin Outward Fling',
        description:
          'Flings skirts, hair, boobs, and hips outward when the character spins around fast. Higher = bigger skirt flare and spin bounce.',
        min: 0.0,
        max: 2.5,
        step: 0.05,
        unit: 'x',
        rose: true,
      },
      {
        key: 'colliderMargin',
        label: '19. Stop Body Clipping',
        description:
          'Invisible cushion that keeps boobs, butt, and skirts from sinking inside the chest, hips, or legs. Slide right (1.0 - 1.5) for cleaner protection against clipping.',
        min: 0.0,
        max: 1.5,
        step: 0.05,
        unit: 'x',
      },
      {
        key: 'windGust',
        label: '20. Stage Breeze / Wind',
        description:
          'Blows steady air across the stage so hair, ribbons, and skirts sway gently even when the character is standing still. Slide left (0) = calm air, no wind.',
        min: 0.0,
        max: 2.5,
        step: 0.05,
        unit: 'x',
      },
    ],
  },
];

const PART_META: {
  key: ZZZPartKey;
  label: string;
  description: string;
  zone: TapJiggleZone;
  rose?: boolean;
}[] = [
  {
    key: 'ass',
    label: 'Ass / Butt',
    description: 'Turn butt bounce on/off or make ONLY the butt jiggle more or less.',
    zone: 'hips',
    rose: true,
  },
  {
    key: 'boobs',
    label: 'Boobs / Chest',
    description: 'Turn boob bounce on/off or make ONLY the boobs jiggle more or less.',
    zone: 'chest',
    rose: true,
  },
  {
    key: 'thighs',
    label: 'Thighs',
    description: 'Turn upper thigh shake on/off or change its strength.',
    zone: 'thigh_l',
    rose: true,
  },
  {
    key: 'belly',
    label: 'Belly / Stomach',
    description: 'Turn belly breathing and tummy squish on/off.',
    zone: 'belly',
  },
  {
    key: 'hair',
    label: 'Hair & Twin-Tails',
    description: 'Turn flowing hair physics on/off or boost hair swing.',
    zone: 'head',
  },
  {
    key: 'skirt',
    label: 'Skirt & Cloth',
    description: 'Turn skirt, dress, and sleeve physics on/off.',
    zone: 'hips',
  },
  {
    key: 'arms',
    label: 'Arms & Sleeves',
    description: 'Small soft follow-through bounce on arms and wide sleeves.',
    zone: 'arm_l',
  },
  {
    key: 'head',
    label: 'Head Follow-Through',
    description: 'Small head nod reaction when stopping fast.',
    zone: 'head',
  },
];

const ZZZ_PRESET_ORDER: ZZZPresetId[] = [
  'zzz_signature',
  'soft_bouncy',
  'athletic_tight',
  'heavy_gelatin',
  'turnaround_max',
];

const SECOND_PRESET_ORDER: SecondJigglePresetId[] = [
  'silk_smooth',
  'ultra_jelly',
  'anime_bounce',
  'heavy_realism',
  'dancer_tight',
];

export const PhysicsTab: React.FC<PhysicsTabProps> = React.memo((props) => {
  const {
    physicsEngineMode,
    onPhysicsEngineModeChange,
    zzzPhysics,
    secondPhysics,
    zzzCustomPresets,
    secondCustomPresets,
    onZzzCustomPresetsChange,
    onSecondCustomPresetsChange,
    physicsFrozen,
    onTogglePhysicsFrozen,
    locked,
    onToggleLock,
    onPhysicsChange,
    onSecondPhysicsChange,
    onTriggerImpulse,
    onExportVaultBackup,
    onImportVaultBackup,
    vaultUpdatedAt,
  } = props;

  const isSecond = physicsEngineMode === 'softbody_50';

  const zzzRef = useRef(zzzPhysics);
  zzzRef.current = zzzPhysics;
  const secondRef = useRef(secondPhysics);
  secondRef.current = secondPhysics;

  const [activeZzzCustomId, setActiveZzzCustomId] = useState<string | null>(null);
  const [activeSecondCustomId, setActiveSecondCustomId] = useState<string | null>(null);
  const [newPresetName, setNewPresetName] = useState('');
  const [presetCodeText, setPresetCodeText] = useState('');
  const [presetNotice, setPresetNotice] = useState<{ text: string; ok: boolean } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const codeTextareaRef = useRef<HTMLTextAreaElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);

  const showNotice = useCallback((text: string, ok = true) => {
    setPresetNotice({ text, ok });
  }, []);

  const updateZzzProp = useCallback(
    (key: ZZZPropertyDef['key'], val: number) => {
      onPhysicsChange({
        ...zzzRef.current,
        [key]: val,
      });
    },
    [onPhysicsChange]
  );

  const updateSecondProp = useCallback(
    (key: SecondNumericKey, val: number) => {
      onSecondPhysicsChange({
        ...secondRef.current,
        [key]: val,
      });
    },
    [onSecondPhysicsChange]
  );

  const applyBuiltInPreset = useCallback(
    (id: ZZZPresetId | SecondJigglePresetId) => {
      if (isSecond) {
        const sid = id as SecondJigglePresetId;
        setActiveSecondCustomId(null);
        onSecondPhysicsChange(createSecondPresetConfig(sid, secondRef.current.parts, true));
        showNotice(`Loaded Soft-Body 50 preset: ${SECOND_PRESETS[sid].label}`);
      } else {
        const zid = id as ZZZPresetId;
        setActiveZzzCustomId(null);
        onPhysicsChange(createZZZPresetConfig(zid, zzzRef.current.parts, true));
        showNotice(`Loaded ZZZ preset: ${ZZZ_PRESETS[zid].label}`);
      }
    },
    [isSecond, onPhysicsChange, onSecondPhysicsChange, showNotice]
  );

  const handleSaveNewCustomPreset = useCallback(
    (baseOverride?: ZZZPresetId | SecondJigglePresetId) => {
      if (isSecond) {
        const sid = baseOverride as SecondJigglePresetId | undefined;
        const targetCfg = sid
          ? createSecondPresetConfig(sid, secondRef.current.parts, true)
          : {
              ...secondRef.current,
              parts: clonePartOverrides(secondRef.current.parts),
            };
        const baseId = targetCfg.presetId || 'silk_smooth';
        const trimmed = newPresetName.trim();
        const fallbackName = sid
          ? `${SECOND_PRESETS[sid].label} Custom ${secondCustomPresets.length + 1}`
          : `Soft-Body 50 Preset ${secondCustomPresets.length + 1}`;
        const finalName = (trimmed || fallbackName).slice(0, 48);

        const entry: SecondJiggleCustomPreset = {
          id: `sb50_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: finalName,
          basedOn: baseId,
          config: targetCfg,
          createdAt: Date.now(),
        };
        const nextList = [entry, ...secondCustomPresets];
        onSecondCustomPresetsChange(nextList);
        setActiveSecondCustomId(entry.id);
        setNewPresetName('');
        if (sid) onSecondPhysicsChange(targetCfg);
        showNotice(`Saved Soft-Body 50 preset "${finalName}" (Update-Protected)`);
      } else {
        const zid = baseOverride as ZZZPresetId | undefined;
        const targetCfg = zid
          ? createZZZPresetConfig(zid, zzzRef.current.parts, true)
          : {
              ...zzzRef.current,
              parts: clonePartOverrides(zzzRef.current.parts),
            };
        const baseId = targetCfg.presetId || 'zzz_signature';
        const trimmed = newPresetName.trim();
        const fallbackName = zid
          ? `${ZZZ_PRESETS[zid].label} Custom ${zzzCustomPresets.length + 1}`
          : `My ZZZ Preset ${zzzCustomPresets.length + 1}`;
        const finalName = (trimmed || fallbackName).slice(0, 48);

        const entry: ZZZCustomPreset = {
          id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: finalName,
          basedOn: baseId,
          config: targetCfg,
          createdAt: Date.now(),
        };
        const nextList = [entry, ...zzzCustomPresets];
        onZzzCustomPresetsChange(nextList);
        setActiveZzzCustomId(entry.id);
        setNewPresetName('');
        if (zid) onPhysicsChange(targetCfg);
        showNotice(`Saved ZZZ preset "${finalName}" (Update-Protected)`);
      }
    },
    [
      isSecond,
      newPresetName,
      onPhysicsChange,
      onSecondCustomPresetsChange,
      onSecondPhysicsChange,
      onZzzCustomPresetsChange,
      secondCustomPresets,
      showNotice,
      zzzCustomPresets,
    ]
  );

  const handleApplyZzzCustom = useCallback(
    (item: ZZZCustomPreset) => {
      setActiveZzzCustomId(item.id);
      onPhysicsChange({
        ...item.config,
        parts: clonePartOverrides(item.config.parts),
      });
      showNotice(`Loaded "${item.name}"`);
    },
    [onPhysicsChange, showNotice]
  );

  const handleApplySecondCustom = useCallback(
    (item: SecondJiggleCustomPreset) => {
      setActiveSecondCustomId(item.id);
      onSecondPhysicsChange({
        ...item.config,
        parts: clonePartOverrides(item.config.parts),
      });
      showNotice(`Loaded "${item.name}"`);
    },
    [onSecondPhysicsChange, showNotice]
  );

  const handleUpdateCustom = useCallback(
    (id: string) => {
      if (isSecond) {
        const updated = secondCustomPresets.map((item) =>
          item.id === id
            ? {
                ...item,
                basedOn: secondRef.current.presetId,
                config: {
                  ...secondRef.current,
                  parts: clonePartOverrides(secondRef.current.parts),
                },
              }
            : item
        );
        onSecondCustomPresetsChange(updated);
        const match = updated.find((u) => u.id === id);
        showNotice(`Updated "${match?.name || 'preset'}" with current 50 sliders`);
      } else {
        const updated = zzzCustomPresets.map((item) =>
          item.id === id
            ? {
                ...item,
                basedOn: zzzRef.current.presetId,
                config: {
                  ...zzzRef.current,
                  parts: clonePartOverrides(zzzRef.current.parts),
                },
              }
            : item
        );
        onZzzCustomPresetsChange(updated);
        const match = updated.find((u) => u.id === id);
        showNotice(`Updated "${match?.name || 'preset'}" with current sliders`);
      }
    },
    [
      isSecond,
      onSecondCustomPresetsChange,
      onZzzCustomPresetsChange,
      secondCustomPresets,
      showNotice,
      zzzCustomPresets,
    ]
  );

  const handleDeleteCustom = useCallback(
    (id: string) => {
      if (isSecond) {
        const target = secondCustomPresets.find((c) => c.id === id);
        onSecondCustomPresetsChange(secondCustomPresets.filter((item) => item.id !== id));
        if (activeSecondCustomId === id) setActiveSecondCustomId(null);
        showNotice(`Deleted "${target?.name || 'preset'}"`);
      } else {
        const target = zzzCustomPresets.find((c) => c.id === id);
        onZzzCustomPresetsChange(zzzCustomPresets.filter((item) => item.id !== id));
        if (activeZzzCustomId === id) setActiveZzzCustomId(null);
        showNotice(`Deleted "${target?.name || 'preset'}"`);
      }
    },
    [
      activeSecondCustomId,
      activeZzzCustomId,
      isSecond,
      onSecondCustomPresetsChange,
      onZzzCustomPresetsChange,
      secondCustomPresets,
      showNotice,
      zzzCustomPresets,
    ]
  );

  const copyTextToClipboard = useCallback(
    async (text: string, tag: string) => {
      setPresetCodeText(text);
      let copied = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
          copied = true;
        }
      } catch {
        copied = false;
      }
      if (!copied && codeTextareaRef.current) {
        try {
          codeTextareaRef.current.focus();
          codeTextareaRef.current.select();
          copied = document.execCommand('copy');
        } catch {
          copied = false;
        }
      }
      setCopiedId(tag);
      setTimeout(() => setCopiedId((cur) => (cur === tag ? null : cur)), 1800);
      showNotice(
        copied
          ? 'Preset code copied! Safe to save or paste anywhere.'
          : 'Code placed in box below — long-press or Ctrl+C to copy.',
        true
      );
    },
    [showNotice]
  );

  const handleCopyCurrentCode = useCallback(() => {
    if (isSecond) {
      const activeCustom = secondCustomPresets.find((p) => p.id === activeSecondCustomId);
      const name = activeCustom?.name || SECOND_PRESETS[secondRef.current.presetId]?.label;
      copyTextToClipboard(exportSecondPresetCode(secondRef.current, name), 'current');
    } else {
      const activeCustom = zzzCustomPresets.find((p) => p.id === activeZzzCustomId);
      const name = activeCustom?.name || ZZZ_PRESETS[zzzRef.current.presetId]?.label;
      copyTextToClipboard(exportZZZPresetCode(zzzRef.current, name), 'current');
    }
  }, [
    activeSecondCustomId,
    activeZzzCustomId,
    copyTextToClipboard,
    isSecond,
    secondCustomPresets,
    zzzCustomPresets,
  ]);

  const handlePasteFromClipboard = useCallback(async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const txt = await navigator.clipboard.readText();
        if (txt && txt.trim()) {
          setPresetCodeText(txt.trim());
          showNotice('Pasted code from clipboard. Tap Apply Code below.');
          return;
        }
      }
    } catch {
      // fallback
    }
    codeTextareaRef.current?.focus();
    showNotice('Tap the code box below and paste your code, then tap Apply Code.');
  }, [showNotice]);

  const handleApplyPastedCode = useCallback(
    (alsoSaveAsPreset: boolean) => {
      try {
        if (isSecond) {
          const { config, name } = parseSecondPresetCode(presetCodeText, secondRef.current);
          onSecondPhysicsChange(config);
          if (alsoSaveAsPreset) {
            const finalName = (
              newPresetName.trim() ||
              name ||
              `Imported Soft-Body ${secondCustomPresets.length + 1}`
            ).slice(0, 48);
            const entry: SecondJiggleCustomPreset = {
              id: `sb50_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              name: finalName,
              basedOn: config.presetId,
              config,
              createdAt: Date.now(),
            };
            onSecondCustomPresetsChange([entry, ...secondCustomPresets]);
            setActiveSecondCustomId(entry.id);
            setNewPresetName('');
            showNotice(`Applied 50-prop code and saved as "${finalName}"`);
          } else {
            setActiveSecondCustomId(null);
            showNotice(name ? `Applied code: ${name}` : '50-property code applied!');
          }
        } else {
          const { config, name } = parseZZZPresetCode(presetCodeText, zzzRef.current);
          onPhysicsChange(config);
          if (alsoSaveAsPreset) {
            const finalName = (
              newPresetName.trim() ||
              name ||
              `Imported ZZZ ${zzzCustomPresets.length + 1}`
            ).slice(0, 48);
            const entry: ZZZCustomPreset = {
              id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              name: finalName,
              basedOn: config.presetId,
              config,
              createdAt: Date.now(),
            };
            onZzzCustomPresetsChange([entry, ...zzzCustomPresets]);
            setActiveZzzCustomId(entry.id);
            setNewPresetName('');
            showNotice(`Applied code and saved as "${finalName}"`);
          } else {
            setActiveZzzCustomId(null);
            showNotice(name ? `Applied code: ${name}` : 'ZZZ preset code applied!');
          }
        }
      } catch (err) {
        showNotice(err instanceof Error ? err.message : 'Invalid preset code.', false);
      }
    },
    [
      isSecond,
      newPresetName,
      onPhysicsChange,
      onSecondCustomPresetsChange,
      onSecondPhysicsChange,
      onZzzCustomPresetsChange,
      presetCodeText,
      secondCustomPresets,
      showNotice,
      zzzCustomPresets,
    ]
  );

  const activeConfigParts = isSecond ? secondPhysics.parts : zzzPhysics.parts;
  const activeEnabled = isSecond ? secondPhysics.enabled : zzzPhysics.enabled;

  const setCurrentParts = useCallback(
    (nextParts: typeof DEFAULT_ZZZ_PART_OVERRIDES) => {
      if (isSecond) {
        onSecondPhysicsChange({ ...secondRef.current, parts: nextParts });
      } else {
        onPhysicsChange({ ...zzzRef.current, parts: nextParts });
      }
    },
    [isSecond, onPhysicsChange, onSecondPhysicsChange]
  );

  const togglePartEnabled = useCallback(
    (partKey: ZZZPartKey) => {
      const parts = clonePartOverrides(isSecond ? secondRef.current.parts : zzzRef.current.parts);
      parts[partKey] = {
        ...parts[partKey],
        enabled: !parts[partKey].enabled,
      };
      setCurrentParts(parts);
    },
    [isSecond, setCurrentParts]
  );

  const updatePartIntensity = useCallback(
    (partKey: ZZZPartKey, intensity: number) => {
      const parts = clonePartOverrides(isSecond ? secondRef.current.parts : zzzRef.current.parts);
      parts[partKey] = {
        ...parts[partKey],
        intensity,
      };
      setCurrentParts(parts);
    },
    [isSecond, setCurrentParts]
  );

  const setAllPartsEnabled = useCallback(
    (enabled: boolean, bodyOnly = false) => {
      const parts = clonePartOverrides(isSecond ? secondRef.current.parts : zzzRef.current.parts);
      (Object.keys(parts) as ZZZPartKey[]).forEach((k) => {
        const isBody = k === 'boobs' || k === 'ass' || k === 'thighs' || k === 'belly';
        parts[k] = {
          ...parts[k],
          enabled: bodyOnly ? isBody : enabled,
        };
      });
      setCurrentParts(parts);
    },
    [isSecond, setCurrentParts]
  );

  const resetAllParts = useCallback(() => {
    setCurrentParts(clonePartOverrides(DEFAULT_ZZZ_PART_OVERRIDES));
  }, [setCurrentParts]);

  const activePartCount = PART_META.filter((m) => activeConfigParts?.[m.key]?.enabled ?? true).length;
  const savedTimeStr = new Date(vaultUpdatedAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <div className="space-y-3">
      {/* Update-Proof Real-Time Vault Protection Banner */}
      <div className="p-2 rounded-lg border border-[#00ffaa]/75 bg-transparent space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <ShieldCheck className="w-3.5 h-3.5 neon-green shrink-0" />
            <div className="min-w-0">
              <div className="text-[10.5px] font-bold neon-green truncate">
                Update-Safe Settings Vault Active
              </div>
              <div className="text-[9.5px] neon-ui/75 truncate">
                Dual-saved to Storage + IndexedDB ({savedTimeStr}) — survives app updates
              </div>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={onExportVaultBackup}
            className="min-h-[24px] px-2 rounded border border-[#00ffaa]/80 neon-green bg-transparent text-[9.5px] font-semibold flex items-center justify-center gap-1"
          >
            <Download className="w-2.5 h-2.5" />
            <span>Save Vault (.json)</span>
          </button>
          <button
            onClick={() => backupInputRef.current?.click()}
            className="min-h-[24px] px-2 rounded border border-[#00f5ff]/80 neon-cyan bg-transparent text-[9.5px] font-semibold flex items-center justify-center gap-1"
          >
            <Upload className="w-2.5 h-2.5" />
            <span>Load Vault (.json)</span>
          </button>
          <input
            ref={backupInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              try {
                await onImportVaultBackup(file);
                showNotice('Restored your full physics vault backup!', true);
              } catch (err) {
                showNotice(err instanceof Error ? err.message : 'Failed to load backup.', false);
              }
            }}
          />
        </div>
      </div>

      {/* Separated Jiggle Engine Switcher */}
      <div className="p-2.5 rounded-lg border border-[#00f5ff]/75 bg-transparent space-y-2">
        <div>
          <div className="text-[11px] font-bold neon-cyan">Select Physics Engine</div>
          <div className="text-[9.5px] neon-ui/80">
            Two completely independent engines with separate sliders &amp; saved custom presets
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => {
              onPhysicsEngineModeChange('zzz_120fps');
              setPresetNotice(null);
            }}
            className={`p-2 rounded-md border bg-transparent text-left transition-colors ${
              !isSecond ? 'border-[#ffe135]' : 'border-cyan-300/30 opacity-75'
            }`}
          >
            <div className={`text-[10.5px] font-bold ${!isSecond ? 'neon-amber' : 'neon-ui'}`}>
              ZZZ 120FPS
            </div>
            <div className="text-[9px] neon-ui/75">20 Core ZZZ Props</div>
          </button>
          <button
            onClick={() => {
              onPhysicsEngineModeChange('softbody_50');
              setPresetNotice(null);
            }}
            className={`p-2 rounded-md border bg-transparent text-left transition-colors ${
              isSecond ? 'border-[#ff4fd8]' : 'border-cyan-300/30 opacity-75'
            }`}
          >
            <div className={`text-[10.5px] font-bold ${isSecond ? 'neon-pink' : 'neon-ui'}`}>
              Soft-Body Pro 50
            </div>
            <div className="text-[9px] neon-ui/75">50 Adjustable Props</div>
          </button>
        </div>
      </div>

      {/* Header Controls Stacked Cleanly */}
      <div className="p-2.5 rounded-lg border border-[#ff4fd8]/65 bg-transparent space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className={`text-[12px] font-bold ${isSecond ? 'neon-pink' : 'neon-amber'}`}>
              {isSecond ? 'Soft-Body Pro 50 Engine' : 'ZZZ 120FPS Jiggle Physics'}
            </div>
            <div className="text-[10px] neon-ui/80 leading-snug">
              {isSecond
                ? '50 deep soft-body properties + anisotropic axes + phase ripples'
                : '20 streamlined properties + custom presets + copy/paste codes'}
            </div>
          </div>
          <button
            onClick={() => {
              if (isSecond) {
                onSecondPhysicsChange({ ...secondPhysics, enabled: !secondPhysics.enabled });
              } else {
                onPhysicsChange({ ...zzzPhysics, enabled: !zzzPhysics.enabled });
              }
            }}
            className={`shrink-0 min-h-[28px] px-3 rounded text-[11px] font-bold border bg-transparent ${
              activeEnabled ? 'border-[#00f5ff] neon-cyan' : 'border-cyan-300/35 neon-ui'
            }`}
          >
            {activeEnabled ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={onToggleLock}
              className={`min-h-[28px] px-2 rounded text-[10.5px] font-semibold border bg-transparent flex items-center justify-center gap-1 ${
                locked ? 'border-[#00f5ff]/75 neon-cyan' : 'border-[#ffe135] neon-amber'
              }`}
            >
              {locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
              <span>{locked ? 'Sliders Locked' : 'Sliders Open'}</span>
            </button>

            <button
              onClick={onTogglePhysicsFrozen}
              className={`min-h-[28px] px-2 rounded text-[10.5px] font-semibold border bg-transparent ${
                physicsFrozen ? 'border-[#ffe135] neon-amber' : 'border-cyan-300/45 neon-ui'
              }`}
            >
              {physicsFrozen ? 'Frozen' : 'Live Sim'}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1">
            <button
              onClick={() => onTriggerImpulse('hips')}
              className="min-h-[28px] px-1 rounded bg-transparent border border-[#ff4fd8] neon-pink text-[9.5px] font-semibold flex items-center justify-center gap-0.5 whitespace-nowrap"
            >
              <Zap className="w-2.5 h-2.5 shrink-0" />
              <span>Poke Ass</span>
            </button>
            <button
              onClick={() => onTriggerImpulse('chest')}
              className="min-h-[28px] px-1 rounded bg-transparent border border-[#ff4fd8]/80 neon-pink text-[9.5px] font-semibold flex items-center justify-center gap-0.5 whitespace-nowrap"
            >
              <Zap className="w-2.5 h-2.5 shrink-0" />
              <span>Poke Boobs</span>
            </button>
            <button
              onClick={() => onTriggerImpulse('all')}
              className="min-h-[28px] px-1 rounded bg-transparent border border-[#00f5ff]/80 neon-cyan text-[9.5px] font-semibold flex items-center justify-center gap-0.5 whitespace-nowrap"
            >
              <Zap className="w-2.5 h-2.5 shrink-0" />
              <span>Bounce All</span>
            </button>
          </div>
        </div>
      </div>

      {/* Built-In Presets (for whichever engine is active) */}
      <div className="p-2.5 rounded-lg border border-[#ffe135]/60 bg-transparent space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <span className="text-[11.5px] font-bold neon-amber">
              {isSecond ? 'Soft-Body 50 Built-In Presets' : 'ZZZ Built-In Presets'}
            </span>
            <div className="text-[10px] neon-ui/80 leading-snug">
              Pick a starting profile, then fine-tune any slider
            </div>
          </div>
          <button
            onClick={() =>
              applyBuiltInPreset(
                isSecond
                  ? secondPhysics.presetId || 'silk_smooth'
                  : zzzPhysics.presetId || 'zzz_signature'
              )
            }
            className="shrink-0 min-h-[24px] px-2 rounded bg-transparent border border-cyan-300/40 neon-ui text-[10px] font-semibold flex items-center gap-1"
          >
            <RotateCcw className="w-2.5 h-2.5" />
            <span>Reset</span>
          </button>
        </div>

        <div className="flex flex-col gap-1.5">
          {!isSecond
            ? ZZZ_PRESET_ORDER.map((id) => {
                const active = !activeZzzCustomId && zzzPhysics.presetId === id;
                const info = ZZZ_PRESETS[id];
                return (
                  <div
                    key={id}
                    className={`w-full rounded-md border bg-transparent px-2.5 py-2 transition-colors space-y-1 ${
                      active ? 'border-[#ffe135]' : 'border-cyan-300/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        onClick={() => applyBuiltInPreset(id)}
                        className="flex-1 text-left min-w-0 bg-transparent"
                      >
                        <div className="flex items-center gap-2">
                          <span className={`text-[11px] font-bold ${active ? 'neon-amber' : 'neon-cyan'}`}>
                            {info.label}
                          </span>
                          {active && <span className="text-[9.5px] font-semibold neon-amber">Active</span>}
                        </div>
                        <div className="text-[10px] neon-ui/80 leading-snug mt-0.5">{info.summary}</div>
                      </button>
                      <button
                        onClick={() => handleSaveNewCustomPreset(id)}
                        title={`Clone ${info.label} into custom presets`}
                        className="shrink-0 min-h-[24px] px-2 rounded border border-[#00ffaa]/70 neon-green bg-transparent text-[9.5px] font-semibold flex items-center gap-0.5"
                      >
                        <Plus className="w-2.5 h-2.5" />
                        <span>Clone</span>
                      </button>
                    </div>
                  </div>
                );
              })
            : SECOND_PRESET_ORDER.map((id) => {
                const active = !activeSecondCustomId && secondPhysics.presetId === id;
                const info = SECOND_PRESETS[id];
                return (
                  <div
                    key={id}
                    className={`w-full rounded-md border bg-transparent px-2.5 py-2 transition-colors space-y-1 ${
                      active ? 'border-[#ff4fd8]' : 'border-cyan-300/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        onClick={() => applyBuiltInPreset(id)}
                        className="flex-1 text-left min-w-0 bg-transparent"
                      >
                        <div className="flex items-center gap-2">
                          <span className={`text-[11px] font-bold ${active ? 'neon-pink' : 'neon-cyan'}`}>
                            {info.label}
                          </span>
                          {active && <span className="text-[9.5px] font-semibold neon-pink">Active</span>}
                        </div>
                        <div className="text-[10px] neon-ui/80 leading-snug mt-0.5">{info.summary}</div>
                      </button>
                      <button
                        onClick={() => handleSaveNewCustomPreset(id)}
                        title={`Clone ${info.label} into custom presets`}
                        className="shrink-0 min-h-[24px] px-2 rounded border border-[#00ffaa]/70 neon-green bg-transparent text-[9.5px] font-semibold flex items-center gap-0.5"
                      >
                        <Plus className="w-2.5 h-2.5" />
                        <span>Clone</span>
                      </button>
                    </div>
                  </div>
                );
              })}
        </div>
      </div>

      {/* Create & Manage Custom Presets (Engine-Separated) */}
      <div className="p-2.5 rounded-lg border border-[#00ffaa]/65 bg-transparent space-y-2">
        <div>
          <div className="text-[11.5px] font-bold neon-green">
            My Saved Presets ({isSecond ? secondCustomPresets.length : zzzCustomPresets.length})
          </div>
          <div className="text-[10px] neon-ui/80 leading-snug">
            Stored safely in your dual-backup Vault so browser/app updates cannot erase them.
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={newPresetName}
            onChange={(e) => setNewPresetName(e.target.value)}
            placeholder={isSecond ? 'Name (e.g. My 50-Prop Silk)' : 'Name (e.g. My Bouncy Setup)'}
            className="select-text flex-1 min-w-0 h-7 px-2 rounded border border-[#00f5ff]/55 bg-transparent text-[10.5px] neon-ui placeholder:text-cyan-100/40 focus:outline-none focus:border-[#00ffaa]"
          />
          <button
            onClick={() => handleSaveNewCustomPreset()}
            className="shrink-0 min-h-[28px] px-2.5 rounded border border-[#00ffaa] neon-green bg-transparent text-[10.5px] font-semibold flex items-center gap-1"
          >
            <Save className="w-3 h-3" />
            <span>Save New</span>
          </button>
        </div>

        {!isSecond && zzzCustomPresets.length > 0 && (
          <div className="flex flex-col gap-1.5">
            {zzzCustomPresets.map((item) => {
              const isSelected = activeZzzCustomId === item.id;
              const baseLabel = ZZZ_PRESETS[item.basedOn]?.label || 'Signature ZZZ';
              return (
                <div
                  key={item.id}
                  className={`rounded-md border px-2 py-1.5 bg-transparent space-y-1.5 ${
                    isSelected ? 'border-[#00ffaa]' : 'border-cyan-300/35'
                  }`}
                >
                  <button
                    onClick={() => handleApplyZzzCustom(item)}
                    className="w-full text-left min-w-0 bg-transparent"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[11px] font-bold truncate ${isSelected ? 'neon-green' : 'neon-cyan'}`}>
                        {item.name}
                      </span>
                      {isSelected && <span className="text-[9.5px] font-semibold neon-green shrink-0">Active</span>}
                    </div>
                    <div className="text-[9.5px] neon-ui/75">
                      {baseLabel} · Ass {item.config.gluteBounce.toFixed(2)}x · Boobs {item.config.chestBounce.toFixed(2)}x
                    </div>
                  </button>
                  <div className="grid grid-cols-3 gap-1">
                    <button
                      onClick={() => handleUpdateCustom(item.id)}
                      className="min-h-[24px] px-1.5 rounded border border-[#ffe135]/70 neon-amber bg-transparent text-[9.5px] font-semibold"
                    >
                      Overwrite
                    </button>
                    <button
                      onClick={() => copyTextToClipboard(exportZZZPresetCode(item.config, item.name), item.id)}
                      className="min-h-[24px] px-1.5 rounded border border-[#00f5ff]/75 neon-cyan bg-transparent text-[9.5px] font-semibold flex items-center justify-center gap-1"
                    >
                      {copiedId === item.id ? <Check className="w-2.5 h-2.5" /> : <ClipboardCopy className="w-2.5 h-2.5" />}
                      <span>{copiedId === item.id ? 'Copied' : 'Copy Code'}</span>
                    </button>
                    <button
                      onClick={() => handleDeleteCustom(item.id)}
                      className="min-h-[24px] px-1.5 rounded border border-[#ff4fd8]/75 neon-pink bg-transparent text-[9.5px] font-semibold flex items-center justify-center gap-1"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {isSecond && secondCustomPresets.length > 0 && (
          <div className="flex flex-col gap-1.5">
            {secondCustomPresets.map((item) => {
              const isSelected = activeSecondCustomId === item.id;
              const baseLabel = SECOND_PRESETS[item.basedOn]?.label || 'Silk Soft-Body';
              return (
                <div
                  key={item.id}
                  className={`rounded-md border px-2 py-1.5 bg-transparent space-y-1.5 ${
                    isSelected ? 'border-[#00ffaa]' : 'border-cyan-300/35'
                  }`}
                >
                  <button
                    onClick={() => handleApplySecondCustom(item)}
                    className="w-full text-left min-w-0 bg-transparent"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[11px] font-bold truncate ${isSelected ? 'neon-green' : 'neon-pink'}`}>
                        {item.name}
                      </span>
                      {isSelected && <span className="text-[9.5px] font-semibold neon-green shrink-0">Active</span>}
                    </div>
                    <div className="text-[9.5px] neon-ui/75">
                      {baseLabel} · Master {item.config.masterStrength.toFixed(2)}x · Bust {item.config.chestBounce.toFixed(2)}x · Glute {item.config.gluteBounce.toFixed(2)}x
                    </div>
                  </button>
                  <div className="grid grid-cols-3 gap-1">
                    <button
                      onClick={() => handleUpdateCustom(item.id)}
                      className="min-h-[24px] px-1.5 rounded border border-[#ffe135]/70 neon-amber bg-transparent text-[9.5px] font-semibold"
                    >
                      Overwrite
                    </button>
                    <button
                      onClick={() => copyTextToClipboard(exportSecondPresetCode(item.config, item.name), item.id)}
                      className="min-h-[24px] px-1.5 rounded border border-[#00f5ff]/75 neon-cyan bg-transparent text-[9.5px] font-semibold flex items-center justify-center gap-1"
                    >
                      {copiedId === item.id ? <Check className="w-2.5 h-2.5" /> : <ClipboardCopy className="w-2.5 h-2.5" />}
                      <span>{copiedId === item.id ? 'Copied' : 'Copy Code'}</span>
                    </button>
                    <button
                      onClick={() => handleDeleteCustom(item.id)}
                      className="min-h-[24px] px-1.5 rounded border border-[#ff4fd8]/75 neon-pink bg-transparent text-[9.5px] font-semibold flex items-center justify-center gap-1"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Copy & Paste Preset Codes */}
      <div className="p-2.5 rounded-lg border border-[#00f5ff]/65 bg-transparent space-y-2">
        <div>
          <div className="text-[11.5px] font-bold neon-cyan">Copy / Paste Preset Code</div>
          <div className="text-[10px] neon-ui/80 leading-snug">
            {isSecond
              ? 'Copy all 50 Soft-Body Pro properties into a portable code or paste a code below.'
              : 'Copy all 20 ZZZ properties into a shareable code or paste any code below.'}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={handleCopyCurrentCode}
            className="min-h-[28px] px-2 rounded border border-[#00f5ff] neon-cyan bg-transparent text-[10px] font-semibold flex items-center justify-center gap-1"
          >
            {copiedId === 'current' ? <Check className="w-3 h-3" /> : <ClipboardCopy className="w-3 h-3" />}
            <span>{copiedId === 'current' ? 'Code Copied!' : 'Copy Current Code'}</span>
          </button>
          <button
            onClick={handlePasteFromClipboard}
            className="min-h-[28px] px-2 rounded border border-[#ff4fd8]/85 neon-pink bg-transparent text-[10px] font-semibold flex items-center justify-center gap-1"
          >
            <ClipboardPaste className="w-3 h-3" />
            <span>Paste From Clipboard</span>
          </button>
        </div>

        <textarea
          ref={codeTextareaRef}
          rows={3}
          value={presetCodeText}
          onChange={(e) => setPresetCodeText(e.target.value)}
          placeholder='Paste preset code JSON here...'
          className="select-text w-full p-2 rounded border border-[#00f5ff]/45 bg-transparent font-mono-tabular text-[10px] neon-ui placeholder:text-cyan-100/40 focus:outline-none focus:border-[#00f5ff] resize-y"
        />

        <div className="grid grid-cols-3 gap-1">
          <button
            onClick={() => handleApplyPastedCode(false)}
            className="min-h-[26px] px-1 rounded border border-[#00f5ff]/85 neon-cyan bg-transparent text-[9.5px] font-semibold whitespace-nowrap"
          >
            Apply Code
          </button>
          <button
            onClick={() => handleApplyPastedCode(true)}
            className="min-h-[26px] px-1 rounded border border-[#00ffaa]/85 neon-green bg-transparent text-[9.5px] font-semibold whitespace-nowrap"
          >
            Apply + Save
          </button>
          <button
            onClick={() => {
              setPresetCodeText('');
              setPresetNotice(null);
            }}
            className="min-h-[26px] px-1 rounded border border-cyan-300/35 neon-ui bg-transparent text-[9.5px] font-semibold whitespace-nowrap"
          >
            Clear
          </button>
        </div>

        {presetNotice && (
          <div
            className={`text-[10px] px-2 py-1 rounded border bg-transparent leading-snug ${
              presetNotice.ok
                ? 'border-[#00ffaa]/75 neon-green'
                : 'border-[#ff4fd8]/85 neon-pink'
            }`}
          >
            {presetNotice.text}
          </div>
        )}
      </div>

      {/* Adjustable Properties (20 for ZZZ 120FPS OR 50 for Soft-Body Pro 50) */}
      {!isSecond
        ? ZZZ_VERTICAL_GROUPS.map((grp) => (
            <div
              key={grp.id}
              className={`p-2.5 rounded-lg border ${locked ? 'border-[#00f5ff]/45' : grp.borderClass} bg-transparent space-y-2.5`}
            >
              <div>
                <div className={`text-[11.5px] font-bold ${grp.titleClass}`}>{grp.title}</div>
                <div className="text-[10px] neon-ui/80 leading-snug">{grp.subtitle}</div>
              </div>

              <div className="flex flex-col gap-3">
                {grp.items.map((prop) => {
                  const val = zzzPhysics[prop.key];
                  const zone = prop.testZone;
                  return (
                    <SliderRow
                      key={prop.key}
                      label={prop.label}
                      description={prop.description}
                      value={typeof val === 'number' ? val : 1.0}
                      defaultValue={ZZZ_PRESETS[zzzPhysics.presetId]?.values[prop.key] ?? ZZZ_PRESETS.zzz_signature.values[prop.key]}
                      min={prop.min}
                      max={prop.max}
                      step={prop.step}
                      unit={prop.unit}
                      rose={prop.rose}
                      locked={locked}
                      testAction={
                        zone
                          ? {
                              label: 'Poke',
                              onClick: () => onTriggerImpulse(zone),
                            }
                          : undefined
                      }
                      onChange={(nextVal) => updateZzzProp(prop.key, nextVal)}
                    />
                  );
                })}
              </div>
            </div>
          ))
        : SECOND_VERTICAL_GROUPS.map((grp) => (
            <div
              key={grp.id}
              className={`p-2.5 rounded-lg border ${locked ? 'border-[#00f5ff]/45' : grp.borderClass} bg-transparent space-y-2.5`}
            >
              <div>
                <div className={`text-[11.5px] font-bold ${grp.titleClass}`}>{grp.title}</div>
                <div className="text-[10px] neon-ui/80 leading-snug">{grp.subtitle}</div>
              </div>

              <div className="flex flex-col gap-3">
                {grp.items.map((prop) => {
                  const val = secondPhysics[prop.key];
                  const zone = prop.testZone;
                  return (
                    <SliderRow
                      key={prop.key}
                      label={prop.label}
                      description={prop.description}
                      value={typeof val === 'number' ? val : 1.0}
                      defaultValue={SECOND_PRESETS[secondPhysics.presetId]?.values[prop.key] ?? SECOND_PRESETS.silk_smooth.values[prop.key]}
                      min={prop.min}
                      max={prop.max}
                      step={prop.step}
                      unit={prop.unit}
                      rose={prop.rose}
                      locked={locked}
                      testAction={
                        zone
                          ? {
                              label: 'Poke',
                              onClick: () => onTriggerImpulse(zone),
                            }
                          : undefined
                      }
                      onChange={(nextVal) => updateSecondProp(prop.key, nextVal)}
                    />
                  );
                })}
              </div>
            </div>
          ))}

      {/* Per-Part Enable & Strength Overrides */}
      <div className="p-2.5 rounded-lg border border-[#ff4fd8]/60 bg-transparent space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-[11.5px] font-bold neon-pink">
              Body Part Switches ({activePartCount}/8 On)
            </div>
            <div className="text-[10px] neon-ui/80 leading-snug">
              Turn each body part on or off, or boost only that part without changing other parts.
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => setAllPartsEnabled(true, false)}
            className="min-h-[26px] px-2 rounded border border-[#00f5ff]/75 neon-cyan bg-transparent text-[10px] font-semibold"
          >
            Enable All Parts
          </button>
          <button
            onClick={() => setAllPartsEnabled(true, true)}
            className="min-h-[26px] px-2 rounded border border-[#ff4fd8]/75 neon-pink bg-transparent text-[10px] font-semibold"
          >
            Body Only (No Hair/Skirt)
          </button>
          <button
            onClick={() => setAllPartsEnabled(false, false)}
            className="min-h-[26px] px-2 rounded border border-cyan-300/40 neon-ui bg-transparent text-[10px] font-semibold"
          >
            Turn All Parts Off
          </button>
          <button
            onClick={resetAllParts}
            className="min-h-[26px] px-2 rounded border border-cyan-300/40 neon-ui bg-transparent text-[10px] font-semibold"
          >
            Reset Part Strengths
          </button>
        </div>

        <div className="flex flex-col gap-2">
          {PART_META.map((item) => {
            const ov = activeConfigParts?.[item.key] ?? DEFAULT_ZZZ_PART_OVERRIDES[item.key];
            return (
              <div
                key={item.key}
                className={`p-2 rounded-md border bg-transparent space-y-1.5 ${
                  ov.enabled
                    ? item.rose
                      ? 'border-[#ff4fd8]/65'
                      : 'border-[#00f5ff]/60'
                    : 'border-cyan-300/25 opacity-70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className={`text-[11px] font-bold ${item.rose ? 'neon-pink' : 'neon-cyan'}`}>
                      {item.label}
                    </div>
                    <div className="text-[10px] neon-ui/80 leading-snug">{item.description}</div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => onTriggerImpulse(item.zone)}
                      className="min-h-[24px] px-2 rounded border border-[#ffe135]/70 neon-amber bg-transparent text-[10px] font-semibold"
                    >
                      Poke
                    </button>
                    <button
                      onClick={() => togglePartEnabled(item.key)}
                      className={`min-h-[24px] px-2 rounded border bg-transparent text-[10px] font-semibold ${
                        ov.enabled
                          ? 'border-[#00f5ff] neon-cyan'
                          : 'border-cyan-300/35 neon-ui'
                      }`}
                    >
                      {ov.enabled ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>

                {ov.enabled && (
                  <SliderRow
                    label={`${item.label} Power`}
                    description="Makes ONLY this part weaker (0.20x = gentle), normal (1.00x), or extra strong (2.00x)."
                    value={ov.intensity}
                    defaultValue={1.0}
                    min={0.2}
                    max={2.0}
                    step={0.05}
                    unit="x"
                    rose={item.rose}
                    locked={locked}
                    onChange={(val) => updatePartIntensity(item.key, val)}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
});
