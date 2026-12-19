package hoop.ballshow.community.service.impl;

import java.util.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import hoop.ballshow.community.domain.BballEmoji;
import hoop.ballshow.community.mapper.BballEmojiMapper;
import hoop.ballshow.community.service.IBballEmojiService;

@Service
public class BballEmojiServiceImpl implements IBballEmojiService
{
    @Autowired
    private BballEmojiMapper emojiMapper;

    @Override
    public List<BballEmoji> selectEmojiList(String category) {
        if (category == null || category.isEmpty()) {
            return emojiMapper.selectAllEmoji();
        }
        return emojiMapper.selectEmojiList(category);
    }

    @Override
    public Map<String, List<BballEmoji>> selectEmojiGroupByCategory() {
        List<BballEmoji> all = emojiMapper.selectAllEmoji();
        Map<String, List<BballEmoji>> group = new LinkedHashMap<>();
        for (BballEmoji emoji : all) {
            group.computeIfAbsent(emoji.getCategory(), k -> new ArrayList<>()).add(emoji);
        }
        return group;
    }
}
