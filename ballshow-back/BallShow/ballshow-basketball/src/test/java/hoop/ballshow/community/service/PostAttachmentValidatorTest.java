package hoop.ballshow.community.service;

import hoop.ballshow.community.domain.vo.AttachmentValidationResult;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import java.io.ByteArrayOutputStream;
import java.io.DataOutputStream;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PostAttachmentValidatorTest
{
    @Test
    void validate_shouldReturnVideoDurationForValidMp4() throws Exception
    {
        MockMultipartFile file = new MockMultipartFile(
            "file",
            "clip.mp4",
            "video/mp4",
            createMp4Bytes(299)
        );

        AttachmentValidationResult result = PostAttachmentValidator.validate(file);

        assertTrue(result.isValid());
        assertEquals("video", result.getFileType());
        assertEquals(Integer.valueOf(299), result.getVideoDuration());
    }

    @Test
    void validate_shouldRejectVideoWhenDurationExceedsLimit() throws Exception
    {
        MockMultipartFile file = new MockMultipartFile(
            "file",
            "too-long.mp4",
            "video/mp4",
            createMp4Bytes(301)
        );

        AttachmentValidationResult result = PostAttachmentValidator.validate(file);

        assertFalse(result.isValid());
        assertEquals("video", result.getFileType());
        assertTrue(result.getErrorMessage().contains("5分钟"));
    }

    @Test
    void validate_shouldRejectVideoWhenDurationCannotBeParsed()
    {
        MockMultipartFile file = new MockMultipartFile(
            "file",
            "broken.mov",
            "video/quicktime",
            new byte[] {1, 2, 3, 4}
        );

        AttachmentValidationResult result = PostAttachmentValidator.validate(file);

        assertFalse(result.isValid());
        assertEquals("video", result.getFileType());
        assertTrue(result.getErrorMessage().contains("时长"));
    }

    private byte[] createMp4Bytes(int durationSeconds) throws IOException
    {
        int timescale = 1000;
        int duration = durationSeconds * timescale;

        ByteArrayOutputStream mvhdPayload = new ByteArrayOutputStream();
        DataOutputStream out = new DataOutputStream(mvhdPayload);
        out.writeByte(0);
        out.write(new byte[3]);
        out.writeInt(0);
        out.writeInt(0);
        out.writeInt(timescale);
        out.writeInt(duration);

        return createBox("moov", createBox("mvhd", mvhdPayload.toByteArray()));
    }

    private byte[] createBox(String type, byte[] payload)
    {
        ByteBuffer buffer = ByteBuffer.allocate(8 + payload.length);
        buffer.putInt(8 + payload.length);
        buffer.put(type.getBytes(StandardCharsets.US_ASCII));
        buffer.put(payload);
        return buffer.array();
    }
}
