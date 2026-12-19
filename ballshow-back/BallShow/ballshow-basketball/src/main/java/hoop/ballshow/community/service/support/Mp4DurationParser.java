package hoop.ballshow.community.service.support;

import java.nio.charset.StandardCharsets;

/**
 * Lightweight MP4/MOV duration parser based on ISO BMFF boxes.
 */
public final class Mp4DurationParser
{
    private static final int SMALL_BOX_HEADER_SIZE = 8;
    private static final int LARGE_BOX_HEADER_SIZE = 16;

    private Mp4DurationParser()
    {
    }

    public static Integer parseDurationSeconds(byte[] data)
    {
        if (data == null || data.length < SMALL_BOX_HEADER_SIZE)
        {
            return null;
        }
        return parseDurationSeconds(data, 0, data.length);
    }

    private static Integer parseDurationSeconds(byte[] data, int start, int end)
    {
        int offset = start;
        while (offset + SMALL_BOX_HEADER_SIZE <= end)
        {
            long boxSize = readUInt32(data, offset);
            String boxType = readType(data, offset + 4);
            int headerSize = SMALL_BOX_HEADER_SIZE;

            if (boxSize == 1)
            {
                if (offset + LARGE_BOX_HEADER_SIZE > end)
                {
                    return null;
                }
                boxSize = readInt64(data, offset + SMALL_BOX_HEADER_SIZE);
                headerSize = LARGE_BOX_HEADER_SIZE;
            }
            else if (boxSize == 0)
            {
                boxSize = end - offset;
            }

            if (boxSize < headerSize || boxSize > end - offset)
            {
                return null;
            }

            int payloadStart = offset + headerSize;
            int payloadEnd = (int) (offset + boxSize);

            if ("mvhd".equals(boxType))
            {
                return parseMovieHeader(data, payloadStart, payloadEnd);
            }

            if (isContainerBox(boxType))
            {
                Integer duration = parseDurationSeconds(data, payloadStart, payloadEnd);
                if (duration != null)
                {
                    return duration;
                }
            }

            offset = payloadEnd;
        }
        return null;
    }

    private static Integer parseMovieHeader(byte[] data, int start, int end)
    {
        if (start >= end)
        {
            return null;
        }

        int version = data[start] & 0xFF;
        int timescaleOffset = version == 1 ? start + 20 : start + 12;
        int durationOffset = version == 1 ? start + 24 : start + 16;
        int durationLength = version == 1 ? 8 : 4;

        if (durationOffset + durationLength > end)
        {
            return null;
        }

        long timescale = readUInt32(data, timescaleOffset);
        long duration = version == 1 ? readInt64(data, durationOffset) : readUInt32(data, durationOffset);
        if (timescale <= 0 || duration < 0)
        {
            return null;
        }

        long seconds = duration / timescale;
        if (duration % timescale != 0)
        {
            seconds += 1;
        }
        return seconds > Integer.MAX_VALUE ? Integer.MAX_VALUE : (int) seconds;
    }

    private static boolean isContainerBox(String boxType)
    {
        return "moov".equals(boxType)
            || "trak".equals(boxType)
            || "mdia".equals(boxType)
            || "minf".equals(boxType)
            || "stbl".equals(boxType)
            || "edts".equals(boxType)
            || "dinf".equals(boxType)
            || "udta".equals(boxType);
    }

    private static String readType(byte[] data, int offset)
    {
        return new String(data, offset, 4, StandardCharsets.US_ASCII);
    }

    private static long readUInt32(byte[] data, int offset)
    {
        return ((long) data[offset] & 0xFF) << 24
            | ((long) data[offset + 1] & 0xFF) << 16
            | ((long) data[offset + 2] & 0xFF) << 8
            | ((long) data[offset + 3] & 0xFF);
    }

    private static long readInt64(byte[] data, int offset)
    {
        return ((long) data[offset] & 0xFF) << 56
            | ((long) data[offset + 1] & 0xFF) << 48
            | ((long) data[offset + 2] & 0xFF) << 40
            | ((long) data[offset + 3] & 0xFF) << 32
            | ((long) data[offset + 4] & 0xFF) << 24
            | ((long) data[offset + 5] & 0xFF) << 16
            | ((long) data[offset + 6] & 0xFF) << 8
            | ((long) data[offset + 7] & 0xFF);
    }
}
