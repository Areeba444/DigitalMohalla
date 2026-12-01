/**
 * Photo picker for handover, return, dispute and listing photos (W17). Each photo uploads as soon as
 * it's picked: JPEG or PNG up to 5 MB, and the server strips EXIF (location) by re-encoding it.
 * If storage isn't configured the server answers 503, and the checklist still counts with a
 * "reduced evidence" mark (FR-B-11).
 */
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Camera, ImagePlus } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import { Icon, Row, T } from './core';

type Shot = {
  uri: string;
  status: 'uploading' | 'done' | 'failed';
  error?: string;
};

export function PhotoPicker({
  upload,
  max = 4,
  label = 'Add photo',
  onChange,
}: {
  upload: (uri: string) => Promise<unknown>;
  max?: number;
  label?: string;
  onChange?: (uploaded: number) => void;
}) {
  const { c } = useTheme();
  const [shots, setShots] = useState<Shot[]>([]);

  const add = async (camera: boolean) => {
    let res: ImagePicker.ImagePickerResult;
    if (camera && Platform.OS !== 'web') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return;
      res = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.7,
      });
    } else {
      res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.7,
      });
    }
    if (res.canceled || !res.assets?.[0]) return;
    const uri = res.assets[0].uri;
    setShots((s) => [...s, { uri, status: 'uploading' }]);
    try {
      await upload(uri);
      setShots((s) => {
        const n = s.map((x) => (x.uri === uri ? { ...x, status: 'done' as const } : x));
        onChange?.(n.filter((x) => x.status === 'done').length);
        return n;
      });
    } catch (e) {
      setShots((s) =>
        s.map((x) =>
          x.uri === uri
            ? {
                ...x,
                status: 'failed' as const,
                error: e instanceof Error ? e.message : 'Upload failed',
              }
            : x,
        ),
      );
    }
  };

  const tile = {
    width: 96,
    height: 96,
    borderRadius: radius.md,
    overflow: 'hidden' as const,
  };
  const failed = shots.find((s) => s.status === 'failed');
  return (
    <View style={{ gap: space.sm }}>
      <Row gap={space.sm} wrap>
        {shots.map((s) => (
          <View key={s.uri} style={[tile, { backgroundColor: c.surface2 }]} accessibilityLabel={`Photo, ${s.status}`}>
            <Image
              source={{ uri: s.uri }}
              style={{
                width: '100%',
                height: '100%',
                opacity: s.status === 'done' ? 1 : 0.5,
              }}
              contentFit="cover"
            />
            {s.status === 'uploading' ? <ActivityIndicator style={{ position: 'absolute', top: 38, left: 38 }} color={c.primary} /> : null}
            {s.status !== 'uploading' ? (
              <View
                style={{
                  position: 'absolute',
                  right: 6,
                  bottom: 6,
                  paddingHorizontal: 6,
                  paddingVertical: 2,
                  borderRadius: 8,
                  backgroundColor: s.status === 'done' ? c.primary : c.tone.coral.solid,
                }}>
                <T v="xs" style={{ color: '#fff' }}>
                  {s.status === 'done' ? 'Saved' : 'Failed'}
                </T>
              </View>
            ) : null}
          </View>
        ))}
        {shots.length < max ? (
          <>
            {Platform.OS !== 'web' ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${label} with the camera`}
                onPress={() => add(true)}
                style={({ pressed }) => [tile, dashed(c.border2, pressed ? c.surface2 : c.surface)]}>
                <Icon as={Camera} />
                <T v="xs" color="text2">
                  Camera
                </T>
              </Pressable>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${label} from your photos`}
              onPress={() => add(false)}
              style={({ pressed }) => [tile, dashed(c.border2, pressed ? c.surface2 : c.surface)]}>
              <Icon as={ImagePlus} />
              <T v="xs" color="text2">
                {Platform.OS === 'web' ? label : 'Gallery'}
              </T>
            </Pressable>
          </>
        ) : null}
      </Row>
      {failed ? (
        <T v="xs" color="coral">
          {failed.error}. You can carry on without photos; the record is marked “reduced evidence”.
        </T>
      ) : (
        <T v="xs" color="text3">
          JPEG or PNG, up to 5 MB each. Location data is removed before the photo is stored.
        </T>
      )}
    </View>
  );
}

const dashed = (border: string, bg: string) => ({
  borderWidth: 1.5,
  borderStyle: 'dashed' as const,
  borderColor: border,
  backgroundColor: bg,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
  gap: 4,
});
