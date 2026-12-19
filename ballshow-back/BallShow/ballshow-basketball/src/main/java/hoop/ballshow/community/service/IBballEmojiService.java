package hoop.ballshow.community.service;

import java.util.List;
import java.util.Map;
import hoop.ballshow.community.domain.BballEmoji;

public interface IBballEmojiService {
    List<BballEmoji> selectEmojiList(String category);
    Map<String, List<BballEmoji>> selectEmojiGroupByCategory();
}
