export interface BlueprintFile {
  path: string;
  description: string;
  content: string;
}

export const ANDROID_BLUEPRINT_FILES: BlueprintFile[] = [
  {
    path: 'app/build.gradle.kts',
    description: 'Compose Material 3, Room, DataStore, OkHttp SSE, and LiteRT-LM dependencies',
    content: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("com.google.devtools.ksp")
}

android {
    namespace = "com.hamyd.ai"
    compileSdk = 35
    defaultConfig {
        applicationId = "com.hamyd.ai"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
        buildConfigField("String", "API_BASE_URL", "\\\"https://your-hamyd-backend.run.app\\\"")
    }
    buildFeatures {
        compose = true
        buildConfig = true
    }
}

dependencies {
    implementation(platform("androidx.compose:compose-bom:2025.02.00"))
    implementation("androidx.compose.material3:material3")
    implementation("androidx.navigation:navigation-compose:2.8.5")
    implementation("androidx.room:room-runtime:2.6.1")
    implementation("androidx.room:room-ktx:2.6.1")
    ksp("androidx.room:room-compiler:2.6.1")
    implementation("androidx.datastore:datastore-preferences:1.1.2")
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    implementation("com.squareup.okhttp3:okhttp-sse:4.12.0")
    // Optional on-device Gemma inference runtime (downloaded models only, never auto-fetched):
    // implementation("com.google.mediapipe:tasks-genai:0.10.20")
}`,
  },
  {
    path: 'app/src/main/java/com/hamyd/ai/data/HamydDatabase.kt',
    description: 'Room database for conversations, messages, and user-approved personal memory',
    content: `package com.hamyd.ai.data

import androidx.room.*
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "conversations")
data class ConversationEntity(
    @PrimaryKey val id: String,
    val title: String,
    val language: String,
    val updatedAt: Long
)

@Entity(tableName = "messages")
data class MessageEntity(
    @PrimaryKey val id: String,
    val conversationId: String,
    val role: String,
    val content: String,
    val createdAt: Long
)

@Entity(tableName = "memories")
data class MemoryEntity(
    @PrimaryKey val id: String,
    val text: String,
    val category: String,
    val enabled: Boolean,
    val createdAt: Long
)

@Dao
interface HamydDao {
    @Query("SELECT * FROM conversations ORDER BY updatedAt DESC")
    fun observeConversations(): Flow<List<ConversationEntity>>

    @Query("SELECT * FROM messages WHERE conversationId = :cid ORDER BY createdAt ASC")
    fun observeMessages(cid: String): Flow<List<MessageEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertConversation(c: ConversationEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertMessage(m: MessageEntity)

    @Query("DELETE FROM conversations WHERE id = :cid")
    suspend fun deleteConversation(cid: String)

    @Query("DELETE FROM messages WHERE conversationId = :cid")
    suspend fun deleteMessagesForConversation(cid: String)

    @Query("SELECT * FROM memories ORDER BY createdAt DESC")
    fun observeMemories(): Flow<List<MemoryEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertMemory(item: MemoryEntity)

    @Query("DELETE FROM memories WHERE id = :id")
    suspend fun deleteMemory(id: String)
}

@Database(entities = [ConversationEntity::class, MessageEntity::class, MemoryEntity::class], version = 1)
abstract class HamydDatabase : RoomDatabase() {
    abstract fun dao(): HamydDao
}`,
  },
  {
    path: 'app/src/main/java/com/hamyd/ai/data/PreferencesStore.kt',
    description: 'DataStore preferences for language (Darija/AR/FR/EN), dark/light theme, and offline mode',
    content: `package com.hamyd.ai.data

import android.content.Context
import androidx.datastore.preferences.core.*
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.dataStore by preferencesDataStore(name = "hamyd_prefs")

class PreferencesStore(private val context: Context) {
    private val KEY_LANGUAGE = stringPreferencesKey("language")
    private val KEY_DARK_THEME = booleanPreferencesKey("dark_theme")
    private val KEY_OFFLINE_MODEL_PATH = stringPreferencesKey("offline_model_path")
    private val KEY_SPEECH_RATE = floatPreferencesKey("speech_rate")

    val language: Flow<String> = context.dataStore.data.map { it[KEY_LANGUAGE] ?: "ary" }
    val darkTheme: Flow<Boolean> = context.dataStore.data.map { it[KEY_DARK_THEME] ?: true }
    val offlineModelPath: Flow<String?> = context.dataStore.data.map { it[KEY_OFFLINE_MODEL_PATH] }
    val speechRate: Flow<Float> = context.dataStore.data.map { it[KEY_SPEECH_RATE] ?: 1.0f }

    suspend fun setLanguage(lang: String) {
        context.dataStore.edit { it[KEY_LANGUAGE] = lang }
    }

    suspend fun setDarkTheme(enabled: Boolean) {
        context.dataStore.edit { it[KEY_DARK_THEME] = enabled }
    }

    suspend fun setOfflineModelPath(path: String?) {
        context.dataStore.edit { prefs ->
            if (path == null) prefs.remove(KEY_OFFLINE_MODEL_PATH)
            else prefs[KEY_OFFLINE_MODEL_PATH] = path
        }
    }
}`,
  },
  {
    path: 'app/src/main/java/com/hamyd/ai/offline/OfflineModelManager.kt',
    description: 'On-device storage check and opt-in Gemma / LiteRT-LM runtime boundary',
    content: `package com.hamyd.ai.offline

import android.app.ActivityManager
import android.content.Context
import android.os.StatFs
import java.io.File

data class DeviceCompatibility(
    val totalRamGb: Double,
    val freeStorageGb: Double,
    val recommendedModel: String,
    val supportsLocalInference: Boolean
)

class OfflineModelManager(private val context: Context) {
    fun checkCompatibility(): DeviceCompatibility {
        val actManager = context.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
        val memInfo = ActivityManager.MemoryInfo()
        actManager.getMemoryInfo(memInfo)
        val totalRamGb = memInfo.totalMem / (1024.0 * 1024.0 * 1024.0)

        val stat = StatFs(context.filesDir.path)
        val freeStorageGb = (stat.availableBlocksLong * stat.blockSizeLong) / (1024.0 * 1024.0 * 1024.0)

        val recommended = when {
            totalRamGb >= 7.0 -> "Gemma 2B (4-bit int4, ~1.5 GB)"
            totalRamGb >= 4.0 -> "Gemma Compact (4-bit quantized, ~1.1 GB)"
            else -> "Cloud mode recommended (low RAM)"
        }
        return DeviceCompatibility(
            totalRamGb = totalRamGb,
            freeStorageGb = freeStorageGb,
            recommendedModel = recommended,
            supportsLocalInference = totalRamGb >= 4.0 && freeStorageGb >= 2.5
        )
    }

    fun isModelInstalled(modelFileName: String): Boolean {
        val target = File(context.filesDir, "models/$modelFileName")
        return target.exists() && target.length() > 100_000_000L
    }
}`,
  },
  {
    path: 'app/src/main/java/com/hamyd/ai/ui/theme/HamydTheme.kt',
    description: 'Material 3 premium obsidian black and brushed gold palette with RTL support',
    content: `package com.hamyd.ai.ui.theme

import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val Obsidian = Color(0xFF0A0A0B)
val MatteSurface = Color(0xFF131315)
val ChampagneGold = Color(0xFFD4AF37)
val WarmIvory = Color(0xFFF4F1EA)
val Alabaster = Color(0xFFFAF8F4)
val BurnishedGold = Color(0xFF9A7418)

private val DarkScheme = darkColorScheme(
    primary = ChampagneGold,
    onPrimary = Obsidian,
    background = Obsidian,
    onBackground = WarmIvory,
    surface = MatteSurface,
    onSurface = WarmIvory
)

private val LightScheme = lightColorScheme(
    primary = BurnishedGold,
    onPrimary = Color.White,
    background = Alabaster,
    onBackground = Color(0xFF171512),
    surface = Color.White,
    onSurface = Color(0xFF171512)
)

@Composable
fun HamydTheme(darkTheme: Boolean = true, content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkScheme else LightScheme,
        content = content
    )
}`,
  },
];

export function downloadAndroidBlueprintBundle(): void {
  const sections = [
    '# HAMYD AI — Native Android (Kotlin & Jetpack Compose) Starter Blueprint',
    '',
    'Generated from HAMYD AI web companion. Import these files into an Android Studio project (minSdk 26, compileSdk 35) to connect to your hosted Express backend (`/api/chat/stream`, `/api/docs/analyze`, `/api/image/analyze`, `/api/image/generate`, `/api/voice/transcribe`, `/api/voice/tts`) without embedding any Gemini API keys in the APK.',
    '',
    ...ANDROID_BLUEPRINT_FILES.flatMap((file) => [
      `## ${file.path}`,
      file.description,
      '',
      '```kotlin',
      file.content,
      '```',
      '',
    ]),
  ];

  const blob = new Blob([sections.join('\n')], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'HAMYD_AI_Android_Kotlin_Blueprint.md';
  a.click();
  URL.revokeObjectURL(url);
}
