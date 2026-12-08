import type { PrismaClient } from '@prisma/client';
import type { CharacterDefinition } from '@kac/shared';

/** Upserts the shared character catalog so conversations and memories can reference it. */
export async function seedCharacters(
  prisma: PrismaClient,
  characters: CharacterDefinition[],
): Promise<void> {
  for (const char of characters) {
    await prisma.character.upsert({
      where: { id: char.id },
      update: {
        slug: char.slug,
        avatarKey: char.avatarKey,
        isFreeTierAvailable: char.isFreeTierAvailable,
      },
      create: {
        id: char.id,
        slug: char.slug,
        avatarKey: char.avatarKey,
        isFreeTierAvailable: char.isFreeTierAvailable,
      },
    });

    const versionData = {
      nameCkb: char.name.ckb,
      nameEn: char.name.en,
      taglineCkb: char.tagline.ckb,
      taglineEn: char.tagline.en,
      backgroundCkb: char.backgroundStory.ckb,
      backgroundEn: char.backgroundStory.en,
      soraniStyleGuide: char.soraniStyleGuide,
      knowledgeBoundaries: char.knowledgeBoundaries,
      safetyBoundaries: char.safetyBoundaries,
      worldConfig: char.world as unknown as object,
    };

    await prisma.characterVersion.upsert({
      where: { characterId_version: { characterId: char.id, version: char.version } },
      update: versionData,
      create: { characterId: char.id, version: char.version, ...versionData },
    });
  }
}
