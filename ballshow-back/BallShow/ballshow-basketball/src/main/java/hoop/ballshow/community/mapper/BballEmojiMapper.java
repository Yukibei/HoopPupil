package hoop.ballshow.community.mapper;

import java.util.List;
import hoop.ballshow.community.domain.BballEmoji;

public interface BballEmojiMapper {
    List<BballEmoji> selectEmojiList(String category);
    List<BballEmoji> selectAllEmoji();
}
